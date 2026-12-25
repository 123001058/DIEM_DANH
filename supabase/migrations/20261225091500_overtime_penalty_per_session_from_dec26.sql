-- =====================================================================
-- TASK-084: Hình phạt làm bù giờ (Tăng ca) khi đi trễ
-- - Áp dụng từ ngày 2026-12-26 trở đi (không hồi tố các phiên <= 2026-12-25).
-- - Tính riêng từng ca (KHÔNG cộng dồn số phút trễ giữa các ca):
--     + Trễ <= 15 phút: 0 tiếng
--     + Trễ > 15 phút (16..29p): 1 tiếng
--     + Trễ 30..44p: 2 tiếng
--     + Trễ 45..59p: 3 tiếng
--     + Trễ 60..74p (1 tiếng): 4 tiếng ... (mỗi bậc 15p = +1 tiếng: floor(m / 15))
-- - Nếu Admin chỉnh/miễn phạt trễ về 0đ (fine_override = true), miễn luôn giờ bù của ca đó.
-- =====================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.calculate_overtime_hours(
  p_late_minutes integer,
  p_session_date date DEFAULT CURRENT_DATE
)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE
    WHEN p_session_date IS NULL OR p_session_date < DATE '2026-12-26' THEN 0
    WHEN coalesce(p_late_minutes, 0) <= 15 THEN 0
    ELSE (coalesce(p_late_minutes, 0) / 15)::integer
  END;
$function$;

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
  v_to date := coalesce(p_to, DATE '2026-12-21');
  v_from date := coalesce(p_from, DATE '2026-12-14');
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
    SELECT
      s.id,
      (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS sess_date
    FROM public.sessions s
    WHERE (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN v_from AND v_to
  ),
  agg_base AS (
    SELECT
      st.mssv,
      st.name,
      count(a.id)::int AS records_count,
      count(*) FILTER (WHERE a.status = 'có mặt')::int AS present_count,
      count(*) FILTER (WHERE a.status = 'đi muộn')::int AS late_count,
      count(*) FILTER (WHERE a.status IN ('có mặt', 'đi muộn'))::int AS attended_count,
      count(*) FILTER (WHERE a.status = 'vắng có phép')::int AS excused_count,
      count(*) FILTER (WHERE a.status = 'vắng không phép')::int AS unexcused_count,
      coalesce(
        sum(
          CASE
            WHEN a.status = 'đi muộn' THEN
              CASE
                WHEN coalesce(a.fine_override, false) THEN
                  greatest(0, coalesce(a.total_fine_vnd, 0) - coalesce(a.early_leave_fine_vnd, 0))
                ELSE
                  coalesce(a.late_fine_vnd, 0)
              END
            ELSE 0
          END
        ),
        0
      )::bigint AS late_fine_vnd,
      coalesce(sum(coalesce(a.late_minutes, 0)) FILTER (WHERE a.status = 'đi muộn'), 0)::int AS total_late_minutes,
      -- Tính giờ tăng ca làm bù RIÊNG TỪNG CA (không cộng dồn phút giữa các ca), áp dụng từ 2026-12-26
      coalesce(
        sum(
          CASE
            WHEN a.status = 'đi muộn' THEN
              public.calculate_overtime_hours(
                CASE
                  WHEN coalesce(a.fine_override, false) THEN
                    CASE
                      WHEN greatest(0, coalesce(a.total_fine_vnd, 0) - coalesce(a.early_leave_fine_vnd, 0)) = 0 THEN 0
                      WHEN coalesce(a.late_minutes, 0) <= 30 THEN
                        least(
                          coalesce(a.late_minutes, 0),
                          (greatest(0, coalesce(a.total_fine_vnd, 0) - coalesce(a.early_leave_fine_vnd, 0)) / 1000)::int
                        )
                      ELSE coalesce(a.late_minutes, 0)
                    END
                  ELSE coalesce(a.late_minutes, 0)
                END,
                ts.sess_date
              )
            ELSE 0
          END
        ),
        0
      )::int AS overtime_hours
    FROM public.students st
    LEFT JOIN (
      public.attendance a
      JOIN target_sessions ts ON ts.id = a.session_id
    ) ON a.mssv = st.mssv
    WHERE coalesce(st.is_active, true) = true
      AND st.mssv <> '123001058'
    GROUP BY st.mssv, st.name
  ),
  agg AS (
    SELECT
      b.*,
      b.late_fine_vnd AS total_fine_vnd,
      (
        b.late_fine_vnd
        + (b.excused_count::bigint * 10000)
        + (b.unexcused_count::bigint * 100000)
      )::bigint AS ranking_fine_vnd
    FROM agg_base b
  ),
  ranked AS (
    SELECT
      *,
      row_number() OVER (
        ORDER BY
          ranking_fine_vnd ASC,
          unexcused_count ASC,
          present_count DESC,
          late_count ASC,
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
        'late_fine_vnd', r.late_fine_vnd,
        'total_fine_vnd', r.total_fine_vnd,
        'ranking_fine_vnd', r.ranking_fine_vnd,
        'total_late_minutes', r.total_late_minutes,
        'overtime_hours', r.overtime_hours,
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

COMMIT;
