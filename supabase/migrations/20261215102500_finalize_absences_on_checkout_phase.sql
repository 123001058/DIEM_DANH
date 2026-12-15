-- Migration: 20261215102500_finalize_absences_on_checkout_phase.sql
-- Description:
--   1. Tách riêng hàm finalize_checkin_absences(p_session_id) để ngay khi phiên chuyển sang pha Checkout
--      (tự động qua sync_scheduled_sessions hoặc Admin bấm Bật mã Checkout), toàn bộ SV chưa quét Check-in
--      đều được chốt ngay thành vắng có phép (0đ) hoặc vắng không phép (100.000đ) — KHÔNG đóng phiên
--      để các bạn đã có mặt/đi muộn vẫn quét được Checkout.
--   2. Cập nhật sync_scheduled_sessions() Step A để đóng & chốt phạt cả các phiên thủ công hết duration_min
--      (kể cả khi checkout_end_at IS NULL).
--   3. Tôn trọng cờ fine_override = true khi finalize_session_penalties chạy cuối phiên.

BEGIN;

-- =====================================================================
-- 1. HÀM CHỐT VẮNG CHECK-IN KHI BẮT ĐẦU PHA CHECKOUT (KHÔNG ĐÓNG PHIÊN)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.finalize_checkin_absences(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_session public.sessions%rowtype;
  v_shift_start timestamptz;
  v_shift_end timestamptz;
  v_shift_dur_min integer;
BEGIN
  SELECT * INTO v_session FROM public.sessions WHERE id = p_session_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_shift_start := coalesce(v_session.shift_start_at, v_session.started_at);
  IF v_session.shift_start_at IS NOT NULL
     AND v_session.checkout_start_at IS NOT NULL
     AND v_session.checkout_start_at > v_session.shift_start_at THEN
    v_shift_dur_min := greatest(1, ceil(extract(epoch FROM (v_session.checkout_start_at - v_session.shift_start_at)) / 60.0)::int);
    v_shift_end := v_session.checkout_start_at;
  ELSE
    v_shift_dur_min := greatest(1, coalesce(v_session.duration_min, 180));
    v_shift_end := v_shift_start + (v_shift_dur_min * interval '1 minute');
  END IF;

  -- 1a. Vắng có phép cho SV có đơn xin nghỉ ĐÃ DUYỆT phủ đúng khung ca
  INSERT INTO public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  SELECT
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Xin nghỉ',
    coalesce((
      SELECT string_agg(r.reason, '; ') FROM public.leave_requests r
      WHERE r.mssv = st.mssv AND r.status = 'approved'
        AND public.leave_request_covers_session(r.leave_date, r.leave_period, v_shift_start, v_shift_dur_min)
    ), 'Nghỉ phép (đã duyệt)'),
    0, 0, false, 0, 0, 0
  FROM public.students st
  WHERE coalesce(st.is_active, true) = true
    AND NOT EXISTS (
      SELECT 1 FROM public.attendance a
      WHERE a.session_id = p_session_id AND a.mssv = st.mssv
    )
    AND EXISTS (
      SELECT 1 FROM public.leave_requests r
      WHERE r.mssv = st.mssv AND r.status = 'approved'
        AND public.leave_request_covers_session(r.leave_date, r.leave_period, v_shift_start, v_shift_dur_min)
    )
  ON CONFLICT (session_id, mssv) DO NOTHING;

  -- 1b. Vắng có phép cho SV trùng lịch học trường ME (bỏ qua báo nghỉ tinh_trang in (1, 2))
  INSERT INTO public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  SELECT DISTINCT ON (st.mssv)
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Học trường',
    (CASE WHEN coalesce(sch.tinh_trang, 0) = 6 THEN 'Lịch thi: ' ELSE 'Lịch học: ' END)
      || sch.subject_name || coalesce(' (' || sch.room_name || ')', ''),
    0, 0, false, 0, 0, 0
  FROM public.students st
  JOIN public.student_schedules sch ON sch.mssv = st.mssv
  WHERE coalesce(st.is_active, true) = true
    AND sch.start_time < v_shift_end
    AND sch.end_time > v_shift_start
    AND coalesce(sch.tinh_trang, 0) NOT IN (1, 2)
    AND NOT EXISTS (
      SELECT 1 FROM public.attendance a
      WHERE a.session_id = p_session_id AND a.mssv = st.mssv
    )
  ORDER BY st.mssv, sch.start_time ASC
  ON CONFLICT (session_id, mssv) DO NOTHING;

  -- 1c. Vắng có phép cho SV trùng lịch ngoài
  INSERT INTO public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  SELECT DISTINCT ON (st.mssv)
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Lịch ngoài',
    'Lịch ngoài: ' || ext.subject_name || coalesce(' (' || ext.room_name || ')', ''),
    0, 0, false, 0, 0, 0
  FROM public.students st
  JOIN public.student_external_schedules ext ON ext.mssv = st.mssv
  WHERE coalesce(st.is_active, true) = true
    AND public.external_schedule_covers_session(
      ext.start_date, ext.end_date, ext.days_of_week, ext.start_time, ext.end_time,
      v_shift_start, v_shift_dur_min
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.attendance a
      WHERE a.session_id = p_session_id AND a.mssv = st.mssv
    )
  ORDER BY st.mssv, ext.start_time ASC
  ON CONFLICT (session_id, mssv) DO NOTHING;

  -- 1d. Các SV active còn lại chưa có bản ghi -> vắng không phép (phạt 100.000đ)
  INSERT INTO public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  SELECT
    p_session_id,
    st.mssv,
    st.name,
    'vắng không phép',
    'Xưởng',
    'Vắng không phép (phạt 100.000đ)',
    0, 0, false, 0, 100000, 100000
  FROM public.students st
  WHERE coalesce(st.is_active, true) = true
    AND NOT EXISTS (
      SELECT 1 FROM public.attendance a
      WHERE a.session_id = p_session_id AND a.mssv = st.mssv
    )
  ON CONFLICT (session_id, mssv) DO NOTHING;
END;
$function$;

REVOKE ALL ON FUNCTION public.finalize_checkin_absences(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_checkin_absences(uuid) TO service_role;

-- =====================================================================
-- 2. CẬP NHẬT finalize_session_penalties DÙNG finalize_checkin_absences
-- =====================================================================
CREATE OR REPLACE FUNCTION public.finalize_session_penalties(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_session public.sessions%rowtype;
BEGIN
  SELECT * INTO v_session FROM public.sessions WHERE id = p_session_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- 1. Bảo đảm mọi SV chưa check-in đều đã được chốt vắng có phép / không phép
  PERFORM public.finalize_checkin_absences(p_session_id);

  -- 2. Chốt phạt về sớm 50.000đ cho SV có mặt/đi muộn nhưng KHÔNG quét Checkout (nếu phiên có checkout_start_at)
  IF v_session.checkout_start_at IS NOT NULL THEN
    UPDATE public.attendance
    SET early_leave = true,
        early_leave_fine_vnd = 50000,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0) + 50000)
    WHERE session_id = p_session_id
      AND status IN ('có mặt', 'đi muộn')
      AND checked_out_at IS NULL
      AND coalesce(fine_override, false) = false;
  END IF;

  -- 3. Chuẩn hóa tiền phạt cho các bản ghi vắng không phép / vắng có phép (không ghi đè fine_override)
  UPDATE public.attendance
  SET absent_fine_vnd = 100000,
      late_fine_vnd = 0,
      early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = 100000
  WHERE session_id = p_session_id
    AND status = 'vắng không phép'
    AND coalesce(fine_override, false) = false
    AND (coalesce(absent_fine_vnd, 0) <> 100000 OR coalesce(total_fine_vnd, 0) <> 100000);

  UPDATE public.attendance
  SET absent_fine_vnd = 0,
      late_minutes = 0,
      late_fine_vnd = 0,
      early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = 0
  WHERE session_id = p_session_id
    AND status = 'vắng có phép'
    AND coalesce(fine_override, false) = false
    AND coalesce(total_fine_vnd, 0) <> 0;

  UPDATE public.sessions
  SET is_open = false
  WHERE id = p_session_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.finalize_session_penalties(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_session_penalties(uuid) TO service_role;

-- =====================================================================
-- 3. CẬP NHẬT sync_scheduled_sessions: CHỐT VẮNG KHI VÀO CHECKOUT + ĐÓNG PHIÊN QUÁ HẠN
-- =====================================================================
CREATE OR REPLACE FUNCTION public.sync_scheduled_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_now timestamptz := now();
  v_expired record;
  v_switch record;
  v_sched public.scheduled_sessions%rowtype;
  v_has_open boolean := false;
  v_new_id uuid;
  v_token text;
  v_dur_min integer;
  v_shift_dur_min integer;
  v_phase text;
  v_shift_date date;
BEGIN
  IF NOT pg_try_advisory_xact_lock(748291045) THEN
    RETURN;
  END IF;

  -- Step A: Chốt phạt toàn bộ phiên & đóng các phiên đang mở đã quá checkout_end_at (hoặc hết duration_min)
  FOR v_expired IN
    SELECT id FROM public.sessions
    WHERE is_open = true
      AND (
        (checkout_end_at IS NOT NULL AND checkout_end_at <= v_now)
        OR (
          checkout_end_at IS NULL
          AND duration_min IS NOT NULL
          AND started_at + duration_min * interval '1 minute' <= v_now
        )
      )
  LOOP
    PERFORM public.finalize_session_penalties(v_expired.id);
    UPDATE public.scheduled_sessions
    SET status = 'closed'
    WHERE opened_session_id = v_expired.id
      AND status = 'opened';
  END LOOP;

  -- Step B: Chuyển pha sang checkout, xoay QR token mới và CHỐT NGAY VẮNG CHECK-IN
  FOR v_switch IN
    SELECT id FROM public.sessions
    WHERE is_open = true
      AND checkout_start_at IS NOT NULL
      AND v_now >= checkout_start_at
      AND coalesce(phase, 'checkin') <> 'checkout'
  LOOP
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    UPDATE public.sessions
    SET phase = 'checkout',
        qr_token = v_token,
        qr_born_at = v_now
    WHERE id = v_switch.id;

    PERFORM public.finalize_checkin_absences(v_switch.id);
  END LOOP;

  -- Step C: Đánh dấu 'closed' cho các lịch hẹn quá hạn close_at nhưng chưa từng mở
  UPDATE public.scheduled_sessions
  SET status = 'closed'
  WHERE status = 'scheduled'
    AND close_at <= v_now;

  -- Step D: Nếu hiện KHÔNG có phiên nào đang mở -> mở lịch hẹn sớm nhất đã tới open_at và chưa quá close_at
  SELECT exists(
    SELECT 1
    FROM public.sessions s
    WHERE s.is_open = true
      AND (
        (s.checkout_end_at IS NOT NULL AND s.checkout_end_at > v_now)
        OR (s.checkout_end_at IS NULL AND (s.duration_min IS NULL OR s.started_at + s.duration_min * interval '1 minute' > v_now))
      )
  ) INTO v_has_open;

  IF v_has_open THEN
    RETURN;
  END IF;

  SELECT * INTO v_sched
  FROM public.scheduled_sessions
  WHERE status = 'scheduled'
    AND open_at <= v_now
    AND close_at > v_now
  ORDER BY open_at ASC, created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_dur_min := greatest(1, ceil(extract(epoch FROM (v_sched.close_at - v_now)) / 60.0)::int);
  v_shift_dur_min := greatest(1, ceil(extract(epoch FROM (v_sched.checkout_start_at - v_sched.shift_start_at)) / 60.0)::int);
  v_phase := CASE WHEN v_now >= v_sched.checkout_start_at THEN 'checkout' ELSE 'checkin' END;
  v_shift_date := (v_sched.shift_start_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;

  INSERT INTO public.sessions(
    session_name, is_open, duration_min, warn_before_min, started_at,
    qr_token, qr_born_at,
    is_auto, shift_code, shift_date, shift_start_at, checkout_start_at, checkout_end_at, phase
  )
  VALUES (
    v_sched.session_name,
    true,
    v_dur_min,
    30,
    v_now,
    v_token,
    v_now,
    true,
    v_sched.shift_code,
    v_shift_date,
    v_sched.shift_start_at,
    v_sched.checkout_start_at,
    v_sched.close_at,
    v_phase
  )
  RETURNING id INTO v_new_id;

  -- Tự động chèn vắng có phép (Học trường ME, Lịch ngoài, Đơn xin nghỉ duyệt)
  INSERT INTO public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  SELECT DISTINCT ON (st.mssv)
    v_new_id, st.mssv, st.name, 'vắng có phép', 'Học trường',
    (CASE WHEN coalesce(sch.tinh_trang, 0) = 6 THEN 'Lịch thi: ' ELSE 'Lịch học: ' END)
      || sch.subject_name || coalesce(' (' || sch.room_name || ')', ''),
    0
  FROM public.students st
  JOIN public.student_schedules sch ON sch.mssv = st.mssv
  WHERE coalesce(st.is_active, true) = true
    AND sch.start_time < v_sched.checkout_start_at
    AND sch.end_time > v_sched.shift_start_at
    AND coalesce(sch.tinh_trang, 0) NOT IN (1, 2)
  ORDER BY st.mssv, sch.start_time ASC
  ON CONFLICT (session_id, mssv) DO NOTHING;

  INSERT INTO public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  SELECT DISTINCT ON (st.mssv)
    v_new_id, st.mssv, st.name, 'vắng có phép', 'Lịch ngoài',
    'Lịch ngoài: ' || ext.subject_name || coalesce(' (' || ext.room_name || ')', ''),
    0
  FROM public.students st
  JOIN public.student_external_schedules ext ON ext.mssv = st.mssv
  WHERE coalesce(st.is_active, true) = true
    AND public.external_schedule_covers_session(
      ext.start_date, ext.end_date, ext.days_of_week, ext.start_time, ext.end_time,
      v_sched.shift_start_at, v_shift_dur_min
    )
  ORDER BY st.mssv, ext.start_time ASC
  ON CONFLICT (session_id, mssv) DO NOTHING;

  INSERT INTO public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  SELECT DISTINCT ON (r.mssv)
    v_new_id, r.mssv, coalesce(st.name, r.mssv), 'vắng có phép', 'Xin nghỉ',
    coalesce(
      'Nghỉ phép (' || CASE r.leave_period
        WHEN 'morning' THEN 'Buổi sáng'
        WHEN 'afternoon' THEN 'Buổi chiều'
        WHEN 'evening' THEN 'Buổi tối'
        ELSE 'Cả ngày'
      END || '): ' || r.reason,
      'Nghỉ phép (đã duyệt)'
    ),
    0
  FROM public.leave_requests r
  LEFT JOIN public.students st ON st.mssv = r.mssv
  WHERE r.status = 'approved'
    AND public.leave_request_covers_session(r.leave_date, r.leave_period, v_sched.shift_start_at, v_shift_dur_min)
  ORDER BY r.mssv, r.created_at DESC
  ON CONFLICT (session_id, mssv) DO UPDATE SET
    status = 'vắng có phép',
    category = 'Xin nghỉ',
    note = excluded.note,
    total_fine_vnd = 0;

  IF v_phase = 'checkout' THEN
    PERFORM public.finalize_checkin_absences(v_new_id);
  END IF;

  UPDATE public.scheduled_sessions
  SET status = 'opened',
      opened_session_id = v_new_id
  WHERE id = v_sched.id;
END;
$function$;

-- =====================================================================
-- 4. CẬP NHẬT admin_set_session_phase: BẬT CHECKOUT CŨNG CHỐT VẮNG NGAY
-- =====================================================================
CREATE OR REPLACE FUNCTION public.admin_set_session_phase(
  p_session_id text,
  p_phase text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_phase text := lower(btrim(coalesce(p_phase, '')));
  v_session public.sessions%rowtype;
  v_now timestamptz := now();
  v_token text;
  v_new_co_start timestamptz;
  v_new_co_end timestamptz;
  v_is_expired boolean := false;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  END IF;

  IF v_phase NOT IN ('checkin', 'checkout') THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_PHASE', 'message', 'Pha không hợp lệ (chỉ chấp nhận checkin hoặc checkout).');
  END IF;

  PERFORM pg_advisory_xact_lock(748291045);

  IF p_session_id IS NOT NULL AND btrim(p_session_id) <> '' THEN
    SELECT * INTO v_session
    FROM public.sessions
    WHERE id::text = btrim(p_session_id)
      AND is_open = true;
  ELSE
    SELECT * INTO v_session
    FROM public.sessions
    WHERE is_open = true
    ORDER BY started_at DESC
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NO_OPEN_SESSION', 'message', 'Không tìm thấy phiên điểm danh đang mở.');
  END IF;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  IF v_phase = 'checkout' THEN
    v_new_co_start := least(coalesce(v_session.checkout_start_at, v_now), v_now);
  ELSE
    v_new_co_start := CASE
      WHEN v_session.checkout_start_at IS NOT NULL AND v_session.checkout_start_at <= v_now THEN NULL
      ELSE v_session.checkout_start_at
    END;
  END IF;

  v_is_expired := (
    (v_session.checkout_end_at IS NOT NULL AND v_session.checkout_end_at <= v_now)
    OR (
      v_session.checkout_end_at IS NULL
      AND v_session.duration_min IS NOT NULL
      AND v_session.started_at + v_session.duration_min * interval '1 minute' <= v_now
    )
  );

  IF v_is_expired THEN
    v_new_co_end := v_now + interval '60 minutes';
  ELSE
    v_new_co_end := v_session.checkout_end_at;
  END IF;

  UPDATE public.sessions
  SET phase = v_phase,
      qr_token = v_token,
      qr_born_at = v_now,
      checkout_start_at = v_new_co_start,
      checkout_end_at = v_new_co_end
  WHERE id = v_session.id;

  IF v_phase = 'checkout' THEN
    PERFORM public.finalize_checkin_absences(v_session.id);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'phase', v_phase,
    'qr_token', v_token,
    'qr_born_at', v_now,
    'checkout_start_at', v_new_co_start,
    'checkout_end_at', v_new_co_end
  );
END;
$function$;

COMMIT;
