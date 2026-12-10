-- Migration: 20261210140000_late_grace_full_minute.sql
-- Mô tả:
--   Chuẩn hóa quy tắc tính phút đi muộn theo TRỌN PHÚT (floor thay vì ceil):
--   - VD vào ca 13:30: từ 13:30:00 đến 13:30:59.999 vẫn tính ĐÚNG GIỜ (0đ).
--   - Qua hẳn sang 13:31:00 (v_now >= v_base_deadline + interval '1 minute') mới tính Đi muộn:
--     v_late_diff_min = floor(extract(epoch from (v_now - v_base_deadline)) / 60.0)::int
--     (13:31:00..13:31:59 = +1p = 1.000đ; 14:00:00..14:00:59 = +30p = 30.000đ; >= 14:01:00 = 50.000đ).
--   Áp dụng đồng bộ cho: submit_attendance, kiosk_record_face_checkin, admin_recalc_attendance_fine.

begin;

-- 1. submit_attendance
create or replace function public.submit_attendance(
  p_session_id text,
  p_token text,
  p_mssv text,
  p_category text,
  p_note text,
  p_device_id text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_uid uuid := auth.uid();
  s public.sessions%rowtype;
  v_mssv text;
  v_name text;
  v_att public.attendance%rowtype;
  v_cat text := left(btrim(coalesce(p_category, '')), 60);
  v_note text := left(btrim(coalesce(p_note, '')), 200);
  v_dev text := btrim(coalesce(p_device_id, ''));
  v_sub text;
  v_room text;
  v_late_min int := 30;
  v_final_status text := 'có mặt';
  v_late_diff_min int := 0;
  v_late_fine int := 0;
  v_dev_check jsonb;
  v_is_checkout boolean := false;
  v_base_deadline timestamptz;
  v_now timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'NO_AUTH', 'message', 'Vui lòng đăng nhập trước khi điểm danh.');
  end if;

  if p_token is null or length(p_token) < 20 or v_dev = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu thông tin điểm danh.');
  end if;

  -- Khóa 1 máy = 1 tài khoản
  v_dev_check := public.bind_or_verify_device(v_dev);
  if coalesce((v_dev_check->>'ok')::boolean, false) = false then
    return v_dev_check;
  end if;

  select btrim(mssv) into v_mssv from public.profiles where user_id = v_uid;
  if v_mssv is null or v_mssv = '' then
    v_mssv := btrim(coalesce(p_mssv, ''));
  end if;
  if v_mssv is null or v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'NO_MSSV', 'message', 'Tài khoản chưa liên kết MSSV.');
  end if;

  -- Đồng bộ trạng thái auto session trước khi kiểm tra
  perform public.ensure_auto_session();

  select * into s from public.sessions where id::text = btrim(p_session_id);
  if not found or not s.is_open
     or (s.checkout_end_at is not null and s.checkout_end_at <= v_now)
     or (s.checkout_end_at is null and s.duration_min is not null and s.started_at + s.duration_min * interval '1 minute' <= v_now) then
    return jsonb_build_object('ok', false, 'code', 'SESSION_CLOSED', 'message', 'Phiên đã đóng hoặc hết giờ.');
  end if;

  if s.qr_token <> p_token then
    return jsonb_build_object('ok', false, 'code', 'TOKEN_INVALID', 'message', 'Mã QR không còn hiệu lực. Vui lòng quét mã mới.');
  end if;

  select name into v_name from public.students where mssv = v_mssv;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_IN_CLASS', 'message', 'MSSV không có trong danh sách lớp.');
  end if;

  v_is_checkout := (coalesce(s.phase, 'checkin') = 'checkout')
                   or (s.checkout_start_at is not null and v_now >= s.checkout_start_at);

  -- ========== NHÁNH CHECKOUT ==========
  if v_is_checkout then
    select * into v_att from public.attendance where session_id = s.id and mssv = v_mssv;
    if not found or v_att.status not in ('có mặt', 'đi muộn') then
      return jsonb_build_object(
        'ok', false,
        'code', 'CHECKOUT_NO_CHECKIN',
        'message', 'Bạn chưa điểm danh đầu ca này nên không thể quét Checkout.'
      );
    end if;

    if v_att.checked_out_at is not null then
      perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
      return jsonb_build_object(
        'ok', false,
        'code', 'ALREADY_CHECKED_OUT',
        'phase', 'checkout',
        'message', 'Bạn đã quét Checkout ca này lúc ' || to_char(v_att.checked_out_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI') || ' rồi.',
        'checked_out_at', v_att.checked_out_at,
        'late_minutes', coalesce(v_att.late_minutes, 0),
        'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
        'early_leave_fine_vnd', 0,
        'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0)
      );
    end if;

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when coalesce(note, '') = '' then 'Checkout lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(note || ' · Checkout ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
        end
    where id = v_att.id;

    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
    return jsonb_build_object(
      'ok', true,
      'code', 'CHECKOUT_OK',
      'phase', 'checkout',
      'name', v_name,
      'mssv', v_mssv,
      'session_id', s.id,
      'status', v_att.status,
      'checked_out_at', v_now,
      'late_minutes', coalesce(v_att.late_minutes, 0),
      'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
      'early_leave_fine_vnd', 0,
      'total_fine_vnd', least(100000, coalesce(v_att.late_fine_vnd, 0))
    );
  end if;

  -- ========== NHÁNH CHECK-IN ==========
  if v_cat = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Vui lòng chọn Lĩnh vực.');
  end if;

  select subject_name, room_name into v_sub, v_room
  from public.student_schedules
  where mssv = v_mssv
    and v_now >= start_time and v_now <= end_time
    and coalesce(tinh_trang, 0) not in (1, 2)
  order by start_time limit 1;

  if v_sub is not null and v_note = '' then
    v_note := 'Trùng lịch: ' || v_sub || coalesce(' (' || v_room || ')', '');
  end if;

  -- Tính đi trễ & tiền phạt theo TRỌN PHÚT (qua hẳn phút kế tiếp mới tính trễ):
  -- VD vào ca 13:30 -> 13:30:00..13:30:59 là ĐÚNG GIỜ (0đ); >= 13:31:00 mới tính trễ +1p (1.000đ).
  if s.shift_start_at is not null then
    v_base_deadline := s.shift_start_at;
  else
    v_late_min := greatest(1, coalesce(s.warn_before_min, 30));
    v_base_deadline := s.started_at + (v_late_min * interval '1 minute');
  end if;

  if v_now >= v_base_deadline + interval '1 minute' then
    v_final_status := 'đi muộn';
    v_late_diff_min := greatest(1, floor(extract(epoch from (v_now - v_base_deadline)) / 60.0)::int);
    v_late_fine := public.calculate_late_fine_vnd(v_late_diff_min);
    if v_note = '' then
      v_note := 'Trễ +' || v_late_diff_min::text || 'p (Phạt ' || to_char(v_late_fine, 'FM999,999') || 'đ)';
    end if;
  else
    v_final_status := 'có mặt';
    v_late_diff_min := 0;
    v_late_fine := 0;
  end if;

  select * into v_att from public.attendance where session_id = s.id and mssv = v_mssv;
  if found then
    if v_att.status in ('có mặt', 'đi muộn') then
      perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
      return jsonb_build_object(
        'ok', false,
        'code', 'ALREADY',
        'phase', 'checkin',
        'message', 'Bạn đã điểm danh phiên này rồi.',
        'late_minutes', coalesce(v_att.late_minutes, 0),
        'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
        'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0)
      );
    end if;

    update public.attendance
    set status = v_final_status,
        category = v_cat,
        note = v_note,
        device_id = v_dev,
        late_minutes = v_late_diff_min,
        late_fine_vnd = v_late_fine,
        absent_fine_vnd = 0,
        total_fine_vnd = v_late_fine,
        created_at = v_now
    where session_id = s.id and mssv = v_mssv;

    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
    return jsonb_build_object(
      'ok', true,
      'code', 'OK',
      'phase', 'checkin',
      'name', v_name,
      'mssv', v_mssv,
      'session_id', s.id,
      'status', v_final_status,
      'late_minutes', v_late_diff_min,
      'late_fine_vnd', v_late_fine,
      'total_fine_vnd', v_late_fine,
      'checkout_start_at', s.checkout_start_at,
      'checkout_end_at', s.checkout_end_at
    );
  end if;

  if exists(select 1 from public.attendance where session_id = s.id and device_id = v_dev and mssv <> v_mssv) then
    return jsonb_build_object('ok', false, 'code', 'DEVICE_USED', 'message', 'Thiết bị này đã điểm danh cho sinh viên khác.');
  end if;

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note, device_id,
    late_minutes, late_fine_vnd, total_fine_vnd
  )
  values(
    s.id, v_mssv, v_name, v_final_status, v_cat, v_note, v_dev,
    v_late_diff_min, v_late_fine, v_late_fine
  );

  perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
  return jsonb_build_object(
    'ok', true,
    'code', 'OK',
    'phase', 'checkin',
    'name', v_name,
    'mssv', v_mssv,
    'session_id', s.id,
    'status', v_final_status,
    'late_minutes', v_late_diff_min,
    'late_fine_vnd', v_late_fine,
    'total_fine_vnd', v_late_fine,
    'checkout_start_at', s.checkout_start_at,
    'checkout_end_at', s.checkout_end_at
  );
exception when unique_violation then
  if s.id is not null and v_mssv is not null and exists (
    select 1 from public.attendance
    where session_id = s.id and mssv = v_mssv and status in ('có mặt', 'đi muộn')
  ) then
    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
  end if;
  return jsonb_build_object('ok', false, 'code', 'ALREADY', 'message', 'Bạn đã điểm danh phiên này rồi.');
end;
$function$;

-- 2. kiosk_record_face_checkin
create or replace function public.kiosk_record_face_checkin(
  p_session_id text,
  p_mssv text,
  p_note text default 'Camera ESP32 điểm danh AI'::text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_sid uuid;
  v_name text;
  v_att public.attendance%rowtype;
  v_final_status text;
  v_late_diff_min int := 0;
  v_late_fine int := 0;
  v_warn int;
  v_note text;
  v_base_deadline timestamptz;
  v_now timestamptz := now();
  v_is_checkout boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Chỉ quản trị viên đã đăng nhập mới được điểm danh bằng khuôn mặt.');
  end if;
  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_MSSV', 'message', 'MSSV không hợp lệ.');
  end if;

  select name into v_name from public.students where mssv = v_mssv;
  if v_name is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy sinh viên có MSSV: ' || v_mssv);
  end if;

  perform public.ensure_auto_session();

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;
  if v_session.id is null or not v_session.is_open then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Chưa có phiên điểm danh nào đang mở.');
  end if;

  v_sid := v_session.id;
  v_is_checkout := (coalesce(v_session.phase, 'checkin') = 'checkout')
                   or (v_session.checkout_start_at is not null and v_now >= v_session.checkout_start_at);

  select * into v_att from public.attendance where session_id = v_sid and mssv = v_mssv;

  if v_is_checkout then
    if not found or v_att.status not in ('có mặt', 'đi muộn') then
      return jsonb_build_object('ok', false, 'code', 'CHECKOUT_NO_CHECKIN', 'message', v_name || ' chưa điểm danh đầu ca.');
    end if;
    if v_att.checked_out_at is not null then
      perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
      return jsonb_build_object('ok', true, 'code', 'ALREADY_CHECKED_OUT', 'phase', 'checkout', 'name', v_name, 'mssv', v_mssv, 'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0));
    end if;

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when coalesce(note, '') = '' then 'Checkout AI lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(note || ' · Checkout AI ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
        end
    where id = v_att.id;

    perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
    return jsonb_build_object('ok', true, 'code', 'CHECKOUT_OK', 'phase', 'checkout', 'name', v_name, 'mssv', v_mssv, 'total_fine_vnd', least(100000, coalesce(v_att.late_fine_vnd, 0)));
  end if;

  if found then
    if v_att.status = 'vắng có phép' then
      return jsonb_build_object('ok', true, 'code', 'EXCUSED_PRESERVED', 'name', v_name, 'mssv', v_mssv, 'status', 'vắng có phép', 'message', 'Giữ nguyên trạng thái Vắng có phép.');
    end if;
    if v_att.status in ('có mặt', 'đi muộn') then
      perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
      return jsonb_build_object('ok', true, 'code', 'ALREADY', 'name', v_name, 'mssv', v_mssv, 'status', v_att.status, 'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0), 'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0));
    end if;
  end if;

  if v_session.shift_start_at is not null then
    v_base_deadline := v_session.shift_start_at;
  else
    v_warn := greatest(1, coalesce(v_session.warn_before_min, 30));
    v_base_deadline := v_session.started_at + (v_warn * interval '1 minute');
  end if;

  -- Chỉ tính đi muộn khi qua hẳn trọn phút kế tiếp (VD 13:30:59 đúng giờ, >= 13:31:00 trễ +1p)
  if v_now >= v_base_deadline + interval '1 minute' then
    v_final_status := 'đi muộn';
    v_late_diff_min := greatest(1, floor(extract(epoch from (v_now - v_base_deadline)) / 60.0)::int);
    v_late_fine := public.calculate_late_fine_vnd(v_late_diff_min);
    v_note := 'Camera ESP32 · Trễ +' || v_late_diff_min::text || 'p (Phạt ' || to_char(v_late_fine, 'FM999,999') || 'đ)';
  else
    v_final_status := 'có mặt';
    v_late_diff_min := 0;
    v_late_fine := 0;
    v_note := coalesce(nullif(btrim(p_note), ''), 'Camera ESP32 điểm danh AI');
  end if;

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, total_fine_vnd, created_at
  )
  values(
    v_sid, v_mssv, v_name, v_final_status, 'Quét mặt', v_note,
    v_late_diff_min, v_late_fine, v_late_fine, v_now
  )
  on conflict (session_id, mssv) do update set
    status = excluded.status,
    category = excluded.category,
    note = excluded.note,
    late_minutes = excluded.late_minutes,
    late_fine_vnd = excluded.late_fine_vnd,
    absent_fine_vnd = 0,
    total_fine_vnd = excluded.total_fine_vnd,
    created_at = v_now;

  perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
  return jsonb_build_object(
    'ok', true,
    'code', 'OK',
    'phase', 'checkin',
    'name', v_name,
    'mssv', v_mssv,
    'status', v_final_status,
    'late_minutes', v_late_diff_min,
    'late_fine_vnd', v_late_fine,
    'total_fine_vnd', v_late_fine
  );
end;
$function$;

-- 3. admin_recalc_attendance_fine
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
      if v_att.created_at >= v_deadline + interval '1 minute' then
        v_late_min := greatest(1, floor(extract(epoch from (v_att.created_at - v_deadline)) / 60.0)::int);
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

revoke all on function public.submit_attendance(text, text, text, text, text, text) from public, anon;
grant execute on function public.submit_attendance(text, text, text, text, text, text) to authenticated, service_role;

revoke all on function public.kiosk_record_face_checkin(text, text, text) from public, anon;
grant execute on function public.kiosk_record_face_checkin(text, text, text) to authenticated, service_role;

revoke all on function public.admin_recalc_attendance_fine(text, text) from public, anon;
grant execute on function public.admin_recalc_attendance_fine(text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
