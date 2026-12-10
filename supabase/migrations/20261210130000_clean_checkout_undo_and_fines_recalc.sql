-- Migration: 20261210130000_clean_checkout_undo_and_fines_recalc.sql
-- Mô tả:
--   1. Làm sạch `admin_manual_checkout`: KHÔNG nối chuỗi rác "· Admin checkout HH:MI" vào cột `note`,
--      đồng thời dọn ghi chú tự động cũ nếu còn sót.
--   2. Bổ sung `admin_undo_checkout(p_session_id, p_mssv)`: cho phép Admin hoàn tác 1 chạm nếu bấm nhầm ✓ CO,
--      và tự tính lại `early_leave_fine_vnd` / `total_fine_vnd`.
--   3. Bổ sung `admin_recalc_attendance_fine(p_session_id, p_mssv)`: đồng bộ lại tiền phạt chuẩn sau khi Admin
--      đổi trạng thái sinh viên (có mặt / đi muộn / vắng có phép / vắng không phép) để Web & Excel khớp 100%.

begin;

-- Helper dọn các ghi chú hệ thống thừa khỏi cột note (giữ nguyên ghi chú thật của người dùng)
create or replace function public._clean_system_attendance_note(p_note text)
returns text
language plpgsql
immutable
as $function$
declare
  v_clean text := btrim(coalesce(p_note, ''));
begin
  -- Xóa các đoạn tự động nối từ checkout / về sớm / đóng phiên cũ
  v_clean := regexp_replace(v_clean, '\s*·?\s*Admin checkout\s*\d{1,2}:\d{2}', '', 'gi');
  v_clean := regexp_replace(v_clean, '\s*·?\s*Checkout(\s+AI)?(\s+lúc)?\s*\d{1,2}:\d{2}', '', 'gi');
  v_clean := regexp_replace(v_clean, '\s*·?\s*Về sớm\s*/\s*không checkout\s*\(\+50\.000đ\)', '', 'gi');
  v_clean := regexp_replace(v_clean, '^\s*Chưa điểm danh\s*\(tự động đóng phiên\)\s*·?\s*', '', 'i');
  v_clean := regexp_replace(v_clean, '^\s*Vắng không phép\s*\(phạt 100\.000đ\)\s*·?\s*', '', 'i');
  v_clean := regexp_replace(v_clean, '^\s*Không có dữ liệu tham gia\s*·?\s*', '', 'i');
  v_clean := btrim(regexp_replace(v_clean, '^\s*·\s*|\s*·\s*$', '', 'g'));
  return v_clean;
end;
$function$;

-- 1. Cập nhật admin_manual_checkout: sạch note, không ghi đè created_at
create or replace function public.admin_manual_checkout(
  p_session_id text,
  p_mssv text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
  v_now timestamptz := now();
  v_total_fine integer;
  v_clean_note text;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu MSSV.');
  end if;

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Không tìm thấy phiên điểm danh.');
  end if;

  select * into v_att
  from public.attendance
  where session_id = v_session.id
    and upper(btrim(mssv)) = upper(v_mssv)
  limit 1;

  if not found or v_att.status not in ('có mặt', 'đi muộn') then
    return jsonb_build_object(
      'ok', false,
      'code', 'NOT_CHECKED_IN',
      'message', 'Sinh viên chưa điểm danh có mặt hoặc đi muộn trong phiên này.'
    );
  end if;

  v_total_fine := least(100000, coalesce(v_att.late_fine_vnd, 0));
  v_clean_note := public._clean_system_attendance_note(v_att.note);

  update public.attendance
  set checked_out_at = v_now,
      early_leave = false,
      early_leave_fine_vnd = 0,
      absent_fine_vnd = 0,
      total_fine_vnd = v_total_fine,
      note = v_clean_note
  where id = v_att.id;

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'mssv', v_att.mssv,
    'checked_out_at', v_now,
    'early_leave', false,
    'early_leave_fine_vnd', 0,
    'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
    'total_fine_vnd', v_total_fine,
    'note', v_clean_note
  );
end;
$function$;

-- 2. Thêm admin_undo_checkout: hoàn tác khi bấm nhầm ✓ CO
create or replace function public.admin_undo_checkout(
  p_session_id text,
  p_mssv text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
  v_is_early boolean := false;
  v_early_fine integer := 0;
  v_total_fine integer := 0;
  v_clean_note text;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu MSSV.');
  end if;

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Không tìm thấy phiên điểm danh.');
  end if;

  select * into v_att
  from public.attendance
  where session_id = v_session.id
    and upper(btrim(mssv)) = upper(v_mssv)
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy bản ghi điểm danh.');
  end if;

  -- Nếu phiên đã đóng và có khung checkout, hủy checkout sẽ tính lại Về sớm (50.000đ)
  if (not v_session.is_open) and v_session.checkout_start_at is not null and v_att.status in ('có mặt', 'đi muộn') then
    v_is_early := true;
    v_early_fine := 50000;
  end if;

  v_total_fine := least(100000, coalesce(v_att.late_fine_vnd, 0) + v_early_fine);
  v_clean_note := public._clean_system_attendance_note(v_att.note);

  update public.attendance
  set checked_out_at = null,
      early_leave = v_is_early,
      early_leave_fine_vnd = v_early_fine,
      total_fine_vnd = v_total_fine,
      note = v_clean_note
  where id = v_att.id;

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'mssv', v_att.mssv,
    'checked_out_at', null,
    'early_leave', v_is_early,
    'early_leave_fine_vnd', v_early_fine,
    'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
    'total_fine_vnd', v_total_fine,
    'note', v_clean_note
  );
end;
$function$;

-- 3. Thêm admin_recalc_attendance_fine: tính lại tiền phạt chuẩn sau khi Admin đổi trạng thái
create or replace function public.admin_recalc_attendance_fine(
  p_session_id text,
  p_mssv text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
  v_late_min integer := 0;
  v_late_fine integer := 0;
  v_early_leave boolean := false;
  v_early_fine integer := 0;
  v_absent_fine integer := 0;
  v_total_fine integer := 0;
  v_checked_out timestamptz;
  v_deadline timestamptz;
  v_clean_note text;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  select * into v_session from public.sessions where id::text = btrim(coalesce(p_session_id, ''));
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Không tìm thấy phiên.');
  end if;

  select * into v_att
  from public.attendance
  where session_id = v_session.id and upper(btrim(mssv)) = upper(v_mssv)
  limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy bản ghi.');
  end if;

  v_clean_note := public._clean_system_attendance_note(v_att.note);
  v_checked_out := v_att.checked_out_at;

  if v_att.status = 'vắng có phép' then
    v_late_min := 0;
    v_late_fine := 0;
    v_early_leave := false;
    v_early_fine := 0;
    v_absent_fine := 0;
    v_checked_out := null;
    v_total_fine := 0;
  elsif v_att.status = 'vắng không phép' then
    v_late_min := 0;
    v_late_fine := 0;
    v_early_leave := false;
    v_early_fine := 0;
    v_absent_fine := 100000;
    v_checked_out := null;
    v_total_fine := 100000;
  elsif v_att.status = 'có mặt' then
    v_late_min := 0;
    v_late_fine := 0;
    v_absent_fine := 0;
    if (not v_session.is_open) and v_session.checkout_start_at is not null and v_checked_out is null then
      v_early_leave := true;
      v_early_fine := 50000;
    end if;
    v_total_fine := least(100000, v_early_fine);
  elsif v_att.status = 'đi muộn' then
    v_absent_fine := 0;
    v_late_min := coalesce(v_att.late_minutes, 0);
    if v_late_min <= 0 then
      v_deadline := coalesce(
        v_session.shift_start_at,
        v_session.started_at + (greatest(1, coalesce(v_session.warn_before_min, 30)) * interval '1 minute')
      );
      if v_att.created_at > v_deadline then
        v_late_min := greatest(1, ceil(extract(epoch from (v_att.created_at - v_deadline)) / 60.0)::int);
      else
        v_late_min := 1;
      end if;
    end if;
    v_late_fine := public.calculate_late_fine_vnd(v_late_min);
    if (not v_session.is_open) and v_session.checkout_start_at is not null and v_checked_out is null then
      v_early_leave := true;
      v_early_fine := 50000;
    end if;
    v_total_fine := least(100000, v_late_fine + v_early_fine);
  end if;

  update public.attendance
  set late_minutes = v_late_min,
      late_fine_vnd = v_late_fine,
      early_leave = v_early_leave,
      early_leave_fine_vnd = v_early_fine,
      absent_fine_vnd = v_absent_fine,
      total_fine_vnd = v_total_fine,
      checked_out_at = v_checked_out,
      note = v_clean_note
  where id = v_att.id;

  return jsonb_build_object(
    'ok', true,
    'late_minutes', v_late_min,
    'late_fine_vnd', v_late_fine,
    'early_leave', v_early_leave,
    'early_leave_fine_vnd', v_early_fine,
    'absent_fine_vnd', v_absent_fine,
    'total_fine_vnd', v_total_fine,
    'checked_out_at', v_checked_out,
    'note', v_clean_note
  );
end;
$function$;

revoke all on function public.admin_undo_checkout(text, text) from public, anon;
revoke all on function public.admin_recalc_attendance_fine(text, text) from public, anon;
grant execute on function public.admin_undo_checkout(text, text) to authenticated, service_role;
grant execute on function public.admin_recalc_attendance_fine(text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
