-- Migration: 20261210170000_fix_reopen_checkout_note_and_server_time.sql
-- Mô tả (TASK-076):
--   1. Tạo helper public.strip_early_leave_note(text) xóa sạch rác 'Về sớm / không checkout (+50.000đ)' khỏi note.
--   2. Tạo RPC public.get_server_time() để đồng bộ đồng hồ server trên Frontend (không chạm get_open_session / FRZ-001).
--   3. Sửa admin_reopen_session(text): gỡ phạt về sớm +50k & note rác cho SV chưa checkout khi mở lại phiên;
--      khôi phục scheduled_sessions.status = 'opened' nếu lịch đang gắn với phiên đó bị đánh 'closed'.
--   4. Sửa submit_attendance & kiosk_record_face_checkin (nhánh Checkout): dùng strip_early_leave_note() để không dính rác.
--   5. Dọn dữ liệu thật bị ảnh hưởng hôm nay (Ca Tối đang mở bị treo phạt 50k; Ca Chiều đã checkout nhưng còn note rác).

begin;

-- 1. Helper xóa rác note 'Về sớm / không checkout (+50.000đ)'
create or replace function public.strip_early_leave_note(p_note text)
returns text
language sql
immutable
as $function$
  select btrim(
    regexp_replace(
      regexp_replace(
        coalesce(p_note, ''),
        '\s*·?\s*Về sớm / không checkout \(\+50\.000đ\)\s*·?\s*',
        ' · ',
        'gi'
      ),
      '^(\s*·\s*)+|(\s*·\s*)+$',
      '',
      'g'
    )
  );
$function$;

-- 2. RPC lấy giờ server để Frontend bù độ lệch đồng hồ thiết bị
create or replace function public.get_server_time()
returns timestamptz
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  select now();
$function$;

revoke all on function public.get_server_time() from public;
grant execute on function public.get_server_time() to anon, authenticated, service_role;

-- 3. Nâng cấp admin_reopen_session(text)
create or replace function public.admin_reopen_session(p_session_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_session public.sessions%rowtype;
  v_now timestamptz := now();
  v_token text;
  v_email text := coalesce(auth.jwt()->>'email', 'Admin');
  v_new_co_end timestamptz;
  v_is_expired boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  select * into v_session
  from public.sessions
  where id::text = btrim(coalesce(p_session_id, ''));

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy phiên.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  update public.sessions
  set is_open = false
  where is_open = true
    and id <> v_session.id;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  v_is_expired := (
    (v_session.checkout_end_at is not null and v_session.checkout_end_at <= v_now + interval '15 minutes')
    or (
      v_session.checkout_end_at is null
      and v_session.duration_min is not null
      and v_session.started_at + v_session.duration_min * interval '1 minute' <= v_now + interval '15 minutes'
    )
  );

  if v_is_expired then
    v_new_co_end := v_now + interval '60 minutes';
  else
    v_new_co_end := v_session.checkout_end_at;
  end if;

  update public.sessions
  set is_open = true,
      qr_token = v_token,
      qr_born_at = v_now,
      checkout_end_at = v_new_co_end
  where id = v_session.id;

  -- Khôi phục trạng thái lịch hẹn về 'opened' nếu trước đó bị đóng tạm
  update public.scheduled_sessions
  set status = 'opened'
  where opened_session_id = v_session.id
    and status = 'closed';

  -- Gỡ phạt về sớm (+50k) & note rác đã chốt nhầm khi đóng tạm cho SV chưa checkout
  update public.attendance
  set early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
      note = public.strip_early_leave_note(note)
  where session_id = v_session.id
    and status in ('có mặt', 'đi muộn')
    and checked_out_at is null
    and (
      coalesce(early_leave, false) = true
      or coalesce(early_leave_fine_vnd, 0) > 0
      or position('không checkout' in lower(coalesce(note, ''))) > 0
    );

  insert into public.attendance_audit_logs(
    session_id, mssv, student_name, old_status, new_status, changed_by, reason, changed_at
  )
  values (
    v_session.id, 'SYSTEM', 'Phiên điểm danh', 'closed', 'active', v_email,
    'Admin mở lại phiên đã đóng', v_now
  );

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'qr_token', v_token,
    'qr_born_at', v_now,
    'checkout_end_at', v_new_co_end
  );
end;
$function$;

-- 4. Cập nhật nhánh Checkout của submit_attendance để làm sạch note rác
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
  v_clean_note text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'NO_AUTH', 'message', 'Vui lòng đăng nhập trước khi điểm danh.');
  end if;

  if p_token is null or length(p_token) < 20 or v_dev = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu thông tin điểm danh.');
  end if;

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

    v_clean_note := public.strip_early_leave_note(v_att.note);

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when v_clean_note = '' then 'Checkout lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(v_clean_note || ' · Checkout ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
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

-- 5. Cập nhật nhánh Checkout của kiosk_record_face_checkin để làm sạch note rác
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
  v_clean_note text;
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

    v_clean_note := public.strip_early_leave_note(v_att.note);

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when v_clean_note = '' then 'Checkout AI lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(v_clean_note || ' · Checkout AI ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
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

-- 6. Dọn dữ liệu thật bị ảnh hưởng bởi lỗi cũ (idempotent):
-- 6a. Phiên đang mở (VD Ca Tối 10/12) nhưng bị treo phạt về sớm 50k từ lúc đóng tạm
update public.attendance a
set early_leave = false,
    early_leave_fine_vnd = 0,
    total_fine_vnd = least(100000, coalesce(a.late_fine_vnd, 0)),
    note = public.strip_early_leave_note(a.note)
from public.sessions s
where a.session_id = s.id
  and s.is_open = true
  and a.status in ('có mặt', 'đi muộn')
  and a.checked_out_at is null
  and (
    coalesce(a.early_leave, false) = true
    or coalesce(a.early_leave_fine_vnd, 0) > 0
    or position('không checkout' in lower(coalesce(a.note, ''))) > 0
  );

-- 6b. Khôi phục scheduled_sessions.status = 'opened' cho các phiên đang mở
update public.scheduled_sessions sc
set status = 'opened'
from public.sessions s
where sc.opened_session_id = s.id
  and s.is_open = true
  and sc.status = 'closed';

-- 6c. Dọn rác 'Về sớm / không checkout (+50.000đ)' trên các bản ghi ĐÃ Checkout
update public.attendance
set note = public.strip_early_leave_note(note)
where checked_out_at is not null
  and position('không checkout' in lower(coalesce(note, ''))) > 0;

notify pgrst, 'reload schema';
commit;
