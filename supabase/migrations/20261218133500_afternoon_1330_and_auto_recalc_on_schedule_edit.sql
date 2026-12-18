-- Migration: 20261218133500_afternoon_1330_and_auto_recalc_on_schedule_edit.sql
-- Description:
--   1. sync_scheduled_sessions: tinh warn_before_min dong tu (shift_start_at - open_at) thay vi gan cung 30.
--   2. admin_update_scheduled_session: khi Admin sua gio Vao ca (p_shift_start_at) cua phien dang mo,
--      tu dong tinh lai trang thai (co mat / di muon), so phut tre va tien phat cho toan bo sinh vien da quet trong phien do!

BEGIN;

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
  v_warn_min integer;
  v_shift_dur_min integer;
  v_phase text;
  v_shift_date date;
BEGIN
  IF NOT pg_try_advisory_xact_lock(748291045) THEN
    RETURN;
  END IF;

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

  UPDATE public.scheduled_sessions
  SET status = 'closed'
  WHERE status = 'scheduled'
    AND close_at <= v_now;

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
  v_warn_min := greatest(1, round(extract(epoch FROM (v_sched.shift_start_at - v_sched.open_at)) / 60.0)::int);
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
    v_warn_min,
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
  v_rec record;
  v_new_late_min int;
  v_new_late_fine int;
  v_base_note text;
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

  -- Nếu lịch đang chạy -> đồng bộ ngay sang phiên đang mở VÀ tự động tính lại các dòng đã điểm danh theo giờ Vào ca mới!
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

    for v_rec in
      select id, created_at, note, early_leave, early_leave_fine_vnd, fine_override
      from public.attendance
      where session_id = v_row.opened_session_id
        and status in ('có mặt', 'đi muộn')
        and created_at is not null
    loop
      v_base_note := btrim(regexp_replace(coalesce(v_rec.note, ''), '(Camera ESP32\s*·\s*)?Trễ \+\d+p \(Phạt [0-9.,]+đ\)', '', 'gi'));
      v_base_note := btrim(regexp_replace(v_base_note, '^\s*·\s*|\s*·\s*$', '', 'g'));

      if v_rec.created_at >= p_shift_start_at + interval '1 minute' then
        v_new_late_min := greatest(1, floor(extract(epoch from (v_rec.created_at - p_shift_start_at)) / 60.0)::int);
        v_new_late_fine := public.calculate_late_fine_vnd(v_new_late_min);
        update public.attendance
        set status = 'đi muộn',
            late_minutes = v_new_late_min,
            late_fine_vnd = case when coalesce(v_rec.fine_override, false) then late_fine_vnd else v_new_late_fine end,
            total_fine_vnd = case
              when coalesce(v_rec.fine_override, false) then total_fine_vnd
              else least(100000, v_new_late_fine + case when coalesce(v_rec.early_leave, false) then coalesce(v_rec.early_leave_fine_vnd, 50000) else 0 end)
            end,
            note = case
              when v_base_note = '' then 'Trễ +' || v_new_late_min::text || 'p (Phạt ' || to_char(v_new_late_fine, 'FM999,999') || 'đ)'
              else v_base_note
            end
        where id = v_rec.id;
      else
        update public.attendance
        set status = 'có mặt',
            late_minutes = 0,
            late_fine_vnd = 0,
            total_fine_vnd = case
              when coalesce(v_rec.fine_override, false) then total_fine_vnd
              else (case when coalesce(v_rec.early_leave, false) then coalesce(v_rec.early_leave_fine_vnd, 50000) else 0 end)
            end,
            note = v_base_note
        where id = v_rec.id;
      end if;
    end loop;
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

COMMIT;
