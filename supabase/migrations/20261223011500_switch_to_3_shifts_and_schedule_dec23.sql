-- =====================================================================
-- TASK-083: Chuyển sang 3 ca/ngày & lên lịch 3 ca ngày 23/12/2026
--   1. Ca Sáng  (morning):   Mở 07:30 · Vào ca 08:00 · Checkout 11:30 · Đóng 12:00
--   2. Ca Chiều (afternoon): Mở 12:30 · Vào ca 13:30 · Checkout 16:00 · Đóng 16:30
--   3. Ca Tối   (evening):   Mở 16:30 · Vào ca 17:00 · Checkout 19:30 · Đóng 20:00
--   - Sửa leave_request_covers_session bỏ '+ interval 1 microsecond' gây tràn
--     đơn nghỉ buổi chiều (17:00) sang Ca Tối (shift_start_at = 17:00).
--   - Cập nhật apply_approved_leave_to_attendance dùng shift_start_at (nếu có)
--     thay vì started_at (vì Ca Tối mở QR từ 16:30) và giữ tương thích phiên cũ
--     "Ca Chiều tối".
--   - Lên sẵn lịch 3 ca cho hôm nay Thứ Tư 2026-12-23.
-- =====================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.leave_request_covers_session(
  p_date date,
  p_period text,
  p_started_at timestamp with time zone,
  p_duration_min integer
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT (p_started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = p_date
    AND (
      p_period = 'full_day'
      OR (
        p_started_at < (
          CASE p_period
            WHEN 'morning'   THEN (p_date + time '12:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
            WHEN 'afternoon' THEN (p_date + time '17:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
            ELSE                  ((p_date + 1) + time '00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
          END
        )
        AND (p_started_at + make_interval(mins => greatest(1, coalesce(p_duration_min, 180)))) > (
          CASE p_period
            WHEN 'morning'   THEN (p_date + time '00:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
            WHEN 'afternoon' THEN (p_date + time '12:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
            ELSE                  (p_date + time '17:00') AT TIME ZONE 'Asia/Ho_Chi_Minh'
          END
        )
      )
    );
$function$;

CREATE OR REPLACE FUNCTION public.apply_approved_leave_to_attendance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
DECLARE
  v_old_status text;
  v_name text;
  v_email text := coalesce(auth.jwt() ->> 'email', 'Admin');
  v_session record;
BEGIN
  SELECT name INTO v_name FROM public.students WHERE mssv = new.mssv;

  IF old.status = 'approved' AND (
    new.status <> 'approved'
    OR old.leave_date IS DISTINCT FROM new.leave_date
    OR old.leave_period IS DISTINCT FROM new.leave_period
  ) THEN
    FOR v_session IN
      SELECT
        s.id,
        coalesce(s.shift_start_at, s.started_at) AS eff_start,
        CASE
          WHEN s.shift_start_at IS NOT NULL AND s.checkout_start_at IS NOT NULL THEN
            greatest(1, ceil(extract(epoch FROM (s.checkout_start_at - s.shift_start_at)) / 60.0)::int)
          ELSE s.duration_min
        END AS eff_dur
      FROM public.sessions s
      WHERE public.leave_request_covers_session(
        old.leave_date,
        old.leave_period,
        coalesce(s.shift_start_at, s.started_at),
        CASE
          WHEN s.shift_start_at IS NOT NULL AND s.checkout_start_at IS NOT NULL THEN
            greatest(1, ceil(extract(epoch FROM (s.checkout_start_at - s.shift_start_at)) / 60.0)::int)
          ELSE s.duration_min
        END
      )
    LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM public.leave_requests r
        WHERE r.id <> new.id
          AND r.mssv = new.mssv
          AND r.status = 'approved'
          AND public.leave_request_covers_session(r.leave_date, r.leave_period, v_session.eff_start, v_session.eff_dur)
      ) THEN
        SELECT status INTO v_old_status
        FROM public.attendance
        WHERE session_id = v_session.id AND mssv = new.mssv AND category = 'Xin nghỉ';

        IF v_old_status = 'vắng có phép' THEN
          UPDATE public.attendance
          SET status = 'vắng không phép',
              category = 'Xưởng',
              note = 'Đơn xin nghỉ đã được điều chỉnh'
          WHERE session_id = v_session.id AND mssv = new.mssv AND category = 'Xin nghỉ';

          INSERT INTO public.attendance_audit_logs(session_id, mssv, student_name, old_status, new_status, changed_by, reason, changed_at)
          VALUES (v_session.id, new.mssv, coalesce(v_name, new.mssv), 'vắng có phép', 'vắng không phép', v_email, 'Đơn xin nghỉ đã bị điều chỉnh', now());
        END IF;
      END IF;
    END LOOP;
  END IF;

  IF new.status = 'approved' AND (
    old.status <> 'approved'
    OR old.leave_date IS DISTINCT FROM new.leave_date
    OR old.leave_period IS DISTINCT FROM new.leave_period
  ) THEN
    FOR v_session IN
      SELECT
        s.id,
        coalesce(s.shift_start_at, s.started_at) AS eff_start,
        CASE
          WHEN s.shift_start_at IS NOT NULL AND s.checkout_start_at IS NOT NULL THEN
            greatest(1, ceil(extract(epoch FROM (s.checkout_start_at - s.shift_start_at)) / 60.0)::int)
          ELSE s.duration_min
        END AS eff_dur
      FROM public.sessions s
      WHERE public.leave_request_covers_session(
        new.leave_date,
        new.leave_period,
        coalesce(s.shift_start_at, s.started_at),
        CASE
          WHEN s.shift_start_at IS NOT NULL AND s.checkout_start_at IS NOT NULL THEN
            greatest(1, ceil(extract(epoch FROM (s.checkout_start_at - s.shift_start_at)) / 60.0)::int)
          ELSE s.duration_min
        END
      )
    LOOP
      SELECT status INTO v_old_status
      FROM public.attendance
      WHERE session_id = v_session.id AND mssv = new.mssv;

      IF v_old_status IS NULL THEN
        INSERT INTO public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
        VALUES (v_session.id, new.mssv, coalesce(v_name, new.mssv), 'vắng có phép', 'Xin nghỉ', new.reason, 0)
        ON CONFLICT (session_id, mssv) DO NOTHING;
        v_old_status := 'chưa điểm danh';
      ELSIF v_old_status IN ('vắng không phép', 'chưa điểm danh') THEN
        UPDATE public.attendance
        SET status = 'vắng có phép',
            category = 'Xin nghỉ',
            note = new.reason,
            absent_fine_vnd = 0,
            total_fine_vnd = 0
        WHERE session_id = v_session.id AND mssv = new.mssv;
      END IF;

      IF v_old_status IN ('chưa điểm danh', 'vắng không phép') THEN
        INSERT INTO public.attendance_audit_logs(session_id, mssv, student_name, old_status, new_status, changed_by, reason, changed_at)
        VALUES (v_session.id, new.mssv, coalesce(v_name, new.mssv), v_old_status, 'vắng có phép', v_email, 'Duyệt đơn xin nghỉ: ' || new.reason, now());
      END IF;
    END LOOP;
  END IF;

  RETURN new;
END;
$function$;

-- Lên sẵn 3 ca cho ngày hôm nay 23/12/2026 (nếu chưa có lịch trùng giờ)
INSERT INTO public.scheduled_sessions (
  session_name, shift_code, open_at, shift_start_at, checkout_start_at, close_at, status
)
SELECT
  v.session_name, v.shift_code, v.open_at, v.shift_start_at, v.checkout_start_at, v.close_at, 'scheduled'
FROM (
  VALUES
    (
      'Ca Sáng (23/12/2026)',
      'morning',
      TIMESTAMPTZ '2026-12-23 07:30:00+07',
      TIMESTAMPTZ '2026-12-23 08:00:00+07',
      TIMESTAMPTZ '2026-12-23 11:30:00+07',
      TIMESTAMPTZ '2026-12-23 12:00:00+07'
    ),
    (
      'Ca Chiều (23/12/2026)',
      'afternoon',
      TIMESTAMPTZ '2026-12-23 12:30:00+07',
      TIMESTAMPTZ '2026-12-23 13:30:00+07',
      TIMESTAMPTZ '2026-12-23 16:00:00+07',
      TIMESTAMPTZ '2026-12-23 16:30:00+07'
    ),
    (
      'Ca Tối (23/12/2026)',
      'evening',
      TIMESTAMPTZ '2026-12-23 16:30:00+07',
      TIMESTAMPTZ '2026-12-23 17:00:00+07',
      TIMESTAMPTZ '2026-12-23 19:30:00+07',
      TIMESTAMPTZ '2026-12-23 20:00:00+07'
    )
) AS v(session_name, shift_code, open_at, shift_start_at, checkout_start_at, close_at)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.scheduled_sessions s
  WHERE s.status IN ('scheduled', 'opened')
    AND s.open_at < v.close_at
    AND s.close_at > v.open_at
);

COMMIT;
