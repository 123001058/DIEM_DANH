-- =====================================================================
-- TASK-091: Giờ tính đi muộn / phạt Ca Sáng riêng theo từng nhóm chuyên môn
-- - Thêm cột morning_late_after (TIME NULL) vào public.team_groups
--   (NULL = dùng giờ chung của phiên; đặt sẵn 10:00 cho Đội điện & Đội lập trình).
-- - Tạo hàm SSOT public.get_effective_shift_start(p_session_id, p_mssv)
--   áp dụng luật MAX(morning_late_after) nếu SV thuộc nhiều đội, chỉ áp dụng cho
--   Ca Sáng (Ca Chiều / Ca Tối giữ nguyên 100%).
-- - Nối toàn bộ 4 RPC (submit_attendance, kiosk_record_face_checkin,
--   admin_recalc_attendance_fine, admin_update_scheduled_session) vào hàm SSOT.
-- - Thêm RPC admin_recalc_open_morning_session() & tự tính lại phiên Ca Sáng
--   đang mở (KHÔNG hồi tố phiên đã đóng trước đó).
-- =====================================================================

BEGIN;

-- 1) Thêm cột cấu hình giờ bắt đầu tính phạt Ca Sáng trên team_groups
ALTER TABLE public.team_groups
  ADD COLUMN IF NOT EXISTS morning_late_after time DEFAULT NULL;

-- Đặt mặc định sau 10:00 cho Đội điện và Đội lập trình
UPDATE public.team_groups
SET morning_late_after = TIME '10:00:00'
WHERE id IN (
  'ca1c46cb-2f1c-4c9f-86c1-57f3f8a9a302'::uuid,
  'e0b96f91-abea-4609-a06b-808508ae9d49'::uuid
)
OR lower(btrim(name)) IN ('đội điện', 'đội lập trình');

-- 2) Hàm SSOT: Tính mốc giờ bắt đầu tính muộn hiệu lực cho (phiên, sinh viên)
CREATE OR REPLACE FUNCTION public.get_effective_shift_start(
  p_session_id uuid,
  p_mssv text
)
RETURNS timestamptz
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_session public.sessions%rowtype;
  v_base timestamptz;
  v_is_morning boolean := false;
  v_team_time time;
  v_sess_date date;
  v_team_deadline timestamptz;
BEGIN
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_session.shift_start_at IS NOT NULL THEN
    v_base := v_session.shift_start_at;
  ELSE
    v_base := v_session.started_at + (greatest(1, coalesce(v_session.warn_before_min, 30)) * interval '1 minute');
  END IF;

  -- Nhận diện Ca Sáng theo shift_code hoặc tên/giờ VN (< 12h) khi phiên tạo thủ công
  v_is_morning := (
    lower(coalesce(v_session.shift_code, '')) = 'morning'
    OR (
      coalesce(btrim(v_session.shift_code), '') = ''
      AND (
        lower(coalesce(v_session.session_name, '')) LIKE '%sáng%'
        OR extract(hour FROM (v_base AT TIME ZONE 'Asia/Ho_Chi_Minh')) < 12
      )
    )
  );

  IF NOT v_is_morning OR nullif(btrim(coalesce(p_mssv, '')), '') IS NULL THEN
    RETURN v_base;
  END IF;

  -- Nếu SV thuộc nhiều đội khác mốc giờ, lấy MAX(morning_late_after) (có lợi nhất cho SV)
  SELECT max(tg.morning_late_after)
  INTO v_team_time
  FROM public.team_group_members tgm
  JOIN public.team_groups tg ON tg.id = tgm.team_id
  WHERE upper(btrim(tgm.mssv)) = upper(btrim(p_mssv))
    AND tg.morning_late_after IS NOT NULL;

  IF v_team_time IS NULL THEN
    RETURN v_base;
  END IF;

  v_sess_date := coalesce(v_session.shift_date, (v_base AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_team_deadline := ((v_sess_date::text || ' ' || to_char(v_team_time, 'HH24:MI:SS'))::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh');

  RETURN greatest(v_base, v_team_deadline);
END;
$function$;

-- 3) Cập nhật submit_attendance (QR Check-in) dùng get_effective_shift_start
CREATE OR REPLACE FUNCTION public.submit_attendance(
  p_session_id text,
  p_token text,
  p_mssv text,
  p_category text,
  p_note text,
  p_device_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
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

  v_base_deadline := public.get_effective_shift_start(s.id, v_mssv);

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

-- 4) Cập nhật kiosk_record_face_checkin (Face AI) dùng get_effective_shift_start
CREATE OR REPLACE FUNCTION public.kiosk_record_face_checkin(
  p_session_id text,
  p_mssv text,
  p_note text DEFAULT 'Camera ESP32 điểm danh AI'::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_sid uuid;
  v_name text;
  v_att public.attendance%rowtype;
  v_final_status text;
  v_late_diff_min int := 0;
  v_late_fine int := 0;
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

  v_base_deadline := public.get_effective_shift_start(v_sid, v_mssv);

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

-- 5) Cập nhật admin_recalc_attendance_fine dùng get_effective_shift_start
CREATE OR REPLACE FUNCTION public.admin_recalc_attendance_fine(p_session_id text, p_mssv text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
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
      v_deadline := public.get_effective_shift_start(v_session.id, v_att.mssv);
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

-- 6) Hàm nội bộ & RPC tính lại điểm danh cho 1 phiên đang mở theo mốc giờ hiệu lực từng đội
CREATE OR REPLACE FUNCTION public._recalc_session_checkins_by_team(p_session_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_rec record;
  v_eff_deadline timestamptz;
  v_new_late_min int;
  v_new_late_fine int;
  v_base_note text;
  v_updated int := 0;
BEGIN
  FOR v_rec IN
    SELECT id, mssv, created_at, note, early_leave, early_leave_fine_vnd, fine_override
    FROM public.attendance
    WHERE session_id = p_session_id
      AND status IN ('có mặt', 'đi muộn')
      AND created_at IS NOT NULL
  LOOP
    v_eff_deadline := public.get_effective_shift_start(p_session_id, v_rec.mssv);
    v_base_note := btrim(regexp_replace(coalesce(v_rec.note, ''), '(Camera ESP32\s*·\s*)?Trễ \+\d+p \(Phạt [0-9.,]+đ\)', '', 'gi'));
    v_base_note := btrim(regexp_replace(v_base_note, '^\s*·\s*|\s*·\s*$', '', 'g'));

    IF v_rec.created_at >= v_eff_deadline + interval '1 minute' THEN
      v_new_late_min := greatest(1, floor(extract(epoch FROM (v_rec.created_at - v_eff_deadline)) / 60.0)::int);
      v_new_late_fine := public.calculate_late_fine_vnd(v_new_late_min);
      UPDATE public.attendance
      SET status = 'đi muộn',
          late_minutes = v_new_late_min,
          late_fine_vnd = CASE WHEN coalesce(v_rec.fine_override, false) THEN late_fine_vnd ELSE v_new_late_fine END,
          total_fine_vnd = CASE
            WHEN coalesce(v_rec.fine_override, false) THEN total_fine_vnd
            ELSE least(100000, v_new_late_fine + CASE WHEN coalesce(v_rec.early_leave, false) THEN coalesce(v_rec.early_leave_fine_vnd, 50000) ELSE 0 END)
          END,
          note = CASE
            WHEN v_base_note = '' THEN 'Trễ +' || v_new_late_min::text || 'p (Phạt ' || to_char(v_new_late_fine, 'FM999,999') || 'đ)'
            ELSE v_base_note
          END
      WHERE id = v_rec.id;
    ELSE
      -- Đúng giờ theo mốc hiệu lực mới -> về 'có mặt', 0đ, xóa fine_override tạm thời nếu có
      UPDATE public.attendance
      SET status = 'có mặt',
          late_minutes = 0,
          late_fine_vnd = 0,
          total_fine_vnd = CASE WHEN coalesce(v_rec.early_leave, false) THEN coalesce(v_rec.early_leave_fine_vnd, 50000) ELSE 0 END,
          fine_override = false,
          fine_override_reason = '',
          note = v_base_note
      WHERE id = v_rec.id;
    END IF;
    v_updated := v_updated + 1;
  END LOOP;

  RETURN v_updated;
END;
$function$;

-- 7) Cập nhật admin_update_scheduled_session dùng _recalc_session_checkins_by_team
CREATE OR REPLACE FUNCTION public.admin_update_scheduled_session(
  p_id uuid,
  p_name text,
  p_shift_code text,
  p_open_at timestamp with time zone,
  p_shift_start_at timestamp with time zone,
  p_checkout_start_at timestamp with time zone,
  p_close_at timestamp with time zone
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_name text := left(btrim(coalesce(p_name, '')), 120);
  v_shift_code text := lower(btrim(coalesce(p_shift_code, 'custom')));
  v_now timestamptz := now();
  v_row public.scheduled_sessions%rowtype;
  v_overlap record;
  v_item public.scheduled_sessions%rowtype;
  v_session_is_open boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if p_id is null then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu ID lịch phiên cần sửa.');
  end if;

  if v_name = '' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_NAME', 'message', 'Vui lòng nhập tên phiên.');
  end if;

  if v_shift_code = '' then
    v_shift_code := 'custom';
  end if;
  if v_shift_code not in ('morning', 'afternoon', 'evening', 'custom') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SHIFT_CODE', 'message', 'Loại ca không hợp lệ.');
  end if;

  if p_open_at is null or p_shift_start_at is null or p_checkout_start_at is null or p_close_at is null then
    return jsonb_build_object('ok', false, 'code', 'INVALID_TIME', 'message', 'Thiếu mốc thời gian của lịch phiên.');
  end if;

  if not (p_open_at <= p_shift_start_at and p_shift_start_at < p_checkout_start_at and p_checkout_start_at < p_close_at) then
    return jsonb_build_object(
      'ok', false,
      'code', 'INVALID_TIME_ORDER',
      'message', 'Thứ tự thời gian không hợp lệ (Mở phiên <= Vào ca < Bắt đầu Checkout < Đóng phiên).'
    );
  end if;

  if p_close_at <= v_now then
    return jsonb_build_object('ok', false, 'code', 'PAST_CLOSE_TIME', 'message', 'Thời gian đóng phiên phải ở tương lai.');
  end if;

  perform pg_advisory_xact_lock(748291045);
  perform public.sync_scheduled_sessions();

  select * into v_row from public.scheduled_sessions where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy lịch phiên.');
  end if;

  if v_row.status in ('closed', 'cancelled') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Không thể chỉnh sửa lịch đã đóng hoặc đã hủy.');
  end if;

  if v_row.status = 'opened' then
    select coalesce(s.is_open, false) into v_session_is_open
    from public.sessions s
    where s.id = v_row.opened_session_id;

    if not coalesce(v_session_is_open, false) then
      return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Phiên của lịch này đã đóng, không thể chỉnh sửa.');
    end if;
  end if;

  select id, session_name, open_at, close_at into v_overlap
  from public.scheduled_sessions
  where id <> p_id
    and status in ('scheduled', 'opened')
    and open_at < p_close_at
    and close_at > p_open_at
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'code', 'OVERLAP',
      'message', 'Khung giờ bị trùng với lịch "' || v_overlap.session_name || '".'
    );
  end if;

  update public.scheduled_sessions
  set session_name = v_name,
      shift_code = v_shift_code,
      open_at = p_open_at,
      shift_start_at = p_shift_start_at,
      checkout_start_at = p_checkout_start_at,
      close_at = p_close_at
  where id = p_id;

  if v_row.status = 'opened' and v_row.opened_session_id is not null then
    update public.sessions
    set session_name = v_name,
        shift_code = v_shift_code,
        shift_date = (p_shift_start_at at time zone 'Asia/Ho_Chi_Minh')::date,
        shift_start_at = p_shift_start_at,
        warn_before_min = greatest(1, round(extract(epoch from (p_shift_start_at - started_at)) / 60.0)::int),
        checkout_start_at = p_checkout_start_at,
        checkout_end_at = p_close_at,
        duration_min = greatest(1, ceil(extract(epoch from (p_close_at - started_at)) / 60.0)::int)
    where id = v_row.opened_session_id
      and is_open = true;

    perform public._recalc_session_checkins_by_team(v_row.opened_session_id);
  end if;

  perform public.sync_scheduled_sessions();
  select * into v_item from public.scheduled_sessions where id = p_id;

  return jsonb_build_object(
    'ok', true,
    'id', v_item.id,
    'item', to_jsonb(v_item)
  );
end;
$function$;

-- 8) RPC gọi khi Admin thay đổi giờ tính phạt Ca Sáng của nhóm -> chỉ tính lại phiên Ca Sáng ĐANG MỞ
CREATE OR REPLACE FUNCTION public.admin_recalc_open_morning_session()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_sess record;
  v_total_rows int := 0;
  v_sessions_count int := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Chỉ Admin mới có quyền thực hiện.');
  END IF;

  FOR v_sess IN
    SELECT id
    FROM public.sessions
    WHERE is_open = true
      AND (
        lower(coalesce(shift_code, '')) = 'morning'
        OR (
          coalesce(btrim(shift_code), '') = ''
          AND (
            lower(coalesce(session_name, '')) LIKE '%sáng%'
            OR extract(hour FROM (coalesce(shift_start_at, started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')) < 12
          )
        )
      )
  LOOP
    v_total_rows := v_total_rows + public._recalc_session_checkins_by_team(v_sess.id);
    v_sessions_count := v_sessions_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'sessions_updated', v_sessions_count,
    'rows_updated', v_total_rows
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.get_effective_shift_start(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_recalc_open_morning_session() TO authenticated;

-- 9) Tính lại NGAY phiên Ca Sáng đang mở hôm nay (KHÔNG đụng bất kỳ phiên đã đóng nào)
DO $$
DECLARE
  v_sess record;
BEGIN
  FOR v_sess IN
    SELECT id
    FROM public.sessions
    WHERE is_open = true
      AND (
        lower(coalesce(shift_code, '')) = 'morning'
        OR lower(coalesce(session_name, '')) LIKE '%sáng%'
      )
  LOOP
    PERFORM public._recalc_session_checkins_by_team(v_sess.id);
  END LOOP;
END $$;

COMMIT;
