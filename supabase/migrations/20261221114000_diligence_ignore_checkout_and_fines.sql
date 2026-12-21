-- =====================================================================
-- TASK-081: Bảng xếp hạng Chuyên cần KHÔNG tính Checkout & KHÔNG tính phạt
-- - Chỉ thống kê theo trạng thái Check-in đầu ca ('có mặt', 'đi muộn',
--   'vắng có phép', 'vắng không phép').
-- - Bỏ hoàn toàn ảnh hưởng của checked_out_at / early_leave và mọi khoản
--   tiền phạt (total_fine_vnd) khỏi thứ tự xếp hạng chuyên cần.
-- - Thứ tự ưu tiên:
--     1. attended_count DESC (tổng số buổi có lên xưởng = Có mặt + Đi muộn)
--     2. present_count DESC  (số buổi đi đúng giờ nhiều hơn)
--     3. unexcused_count ASC (ít buổi vắng không phép hơn)
--     4. total_late_minutes ASC (tổng số phút trễ ít hơn)
--     5. name ASC
-- =====================================================================

CREATE OR REPLACE FUNCTION public._calc_diligence_ranking(
  p_from date DEFAULT NULL::date,
  p_to date DEFAULT NULL::date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_to date := coalesce(p_to, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_from date := coalesce(p_from, v_to - 30);
  v_total_sessions int := 0;
  v_result jsonb := '[]'::jsonb;
BEGIN
  IF v_from > v_to THEN
    v_from := v_to;
  END IF;

  SELECT count(*)::int
  INTO v_total_sessions
  FROM public.sessions s
  WHERE (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN v_from AND v_to;

  WITH target_sessions AS (
    SELECT s.id
    FROM public.sessions s
    WHERE (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN v_from AND v_to
  ),
  agg AS (
    SELECT
      st.mssv,
      st.name,
      count(a.id)::int AS records_count,
      count(*) FILTER (WHERE a.status = 'có mặt')::int AS present_count,
      count(*) FILTER (WHERE a.status = 'đi muộn')::int AS late_count,
      count(*) FILTER (WHERE a.status IN ('có mặt', 'đi muộn'))::int AS attended_count,
      count(*) FILTER (WHERE a.status = 'vắng có phép')::int AS excused_count,
      count(*) FILTER (WHERE a.status = 'vắng không phép')::int AS unexcused_count,
      coalesce(sum(coalesce(a.late_minutes, 0)) FILTER (WHERE a.status = 'đi muộn'), 0)::int AS total_late_minutes
    FROM public.students st
    LEFT JOIN public.attendance a
      ON a.mssv = st.mssv
     AND a.session_id IN (SELECT id FROM target_sessions)
    WHERE coalesce(st.is_active, true) = true
    GROUP BY st.mssv, st.name
  ),
  ranked AS (
    SELECT
      *,
      row_number() OVER (
        ORDER BY
          attended_count DESC,
          present_count DESC,
          unexcused_count ASC,
          total_late_minutes ASC,
          name ASC
      )::int AS rank
    FROM agg
  )
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'rank', r.rank,
        'mssv', r.mssv,
        'name', r.name,
        'total_sessions', v_total_sessions,
        'records_count', r.records_count,
        'present_count', r.present_count,
        'late_count', r.late_count,
        'attended_count', r.attended_count,
        'excused_count', r.excused_count,
        'unexcused_count', r.unexcused_count,
        'total_fine_vnd', 0,
        'total_late_minutes', r.total_late_minutes,
        'is_most_diligent', (r.rank = 1)
      )
      ORDER BY r.rank ASC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM ranked r;

  RETURN v_result;
END;
$function$;
