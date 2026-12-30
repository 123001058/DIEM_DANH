-- =====================================================================
-- TASK-088: Cho phép Sinh viên xem BXH Chuyên cần tuần & bấm xem chi tiết
-- lý do phạt từng ca (tách biệt hoàn toàn khỏi phiếu bầu kín - TASK-078).
-- =====================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.student_get_diligence_ranking(
  p_from date DEFAULT NULL::date,
  p_to date DEFAULT NULL::date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_my_mssv text := '';
  v_today date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_to date := coalesce(p_to, v_today);
  v_from date := coalesce(p_from, v_to - 6);
  v_diligence jsonb := '[]'::jsonb;
  v_total_fund bigint := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHORIZED', 'message', 'Vui lòng đăng nhập.');
  END IF;

  IF v_from > v_to THEN
    v_from := v_to;
  END IF;

  SELECT coalesce(p.mssv, '') INTO v_my_mssv
  FROM public.profiles p
  WHERE p.user_id = v_uid
  LIMIT 1;

  v_diligence := public._calc_diligence_ranking(v_from, v_to);

  SELECT coalesce(sum((elem->>'total_fine_vnd')::bigint), 0)
  INTO v_total_fund
  FROM jsonb_array_elements(v_diligence) elem;

  RETURN jsonb_build_object(
    'ok', true,
    'my_mssv', v_my_mssv,
    'from_date', to_char(v_from, 'YYYY-MM-DD'),
    'to_date', to_char(v_to, 'YYYY-MM-DD'),
    'total_fund_vnd', v_total_fund,
    'diligence', v_diligence
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.student_get_diligence_details(
  p_mssv text,
  p_from date DEFAULT NULL::date,
  p_to date DEFAULT NULL::date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_today date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_to date := coalesce(p_to, v_today);
  v_from date := coalesce(p_from, v_to - 6);
  v_name text;
  v_items jsonb := '[]'::jsonb;
  v_summary jsonb := '{}'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHORIZED', 'message', 'Vui lòng đăng nhập.');
  END IF;

  IF v_mssv = '' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_MSSV', 'message', 'Thiếu MSSV.');
  END IF;

  IF v_from > v_to THEN
    v_from := v_to;
  END IF;

  SELECT coalesce(st.name, v_mssv) INTO v_name
  FROM public.students st
  WHERE upper(btrim(st.mssv)) = upper(v_mssv)
  LIMIT 1;
  v_name := coalesce(v_name, v_mssv);

  WITH target_sessions AS (
    SELECT
      s.id,
      s.session_name,
      coalesce(s.shift_start_at, s.started_at) AS eff_start_at,
      (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS sess_date
    FROM public.sessions s
    WHERE (coalesce(s.shift_start_at, s.started_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN v_from AND v_to
  ),
  detailed AS (
    SELECT
      ts.id AS session_id,
      coalesce(ts.session_name, 'Phiên điểm danh') AS session_name,
      ts.sess_date,
      ts.eff_start_at,
      a.created_at AS checkin_at,
      a.status,
      coalesce(a.category, '') AS category,
      coalesce(a.late_minutes, 0)::int AS late_minutes,
      CASE
        WHEN a.status = 'đi muộn' THEN
          CASE
            WHEN coalesce(a.fine_override, false) THEN
              greatest(0, coalesce(a.total_fine_vnd, 0) - coalesce(a.early_leave_fine_vnd, 0))
            ELSE
              coalesce(a.late_fine_vnd, 0)
          END
        ELSE 0
      END::bigint AS late_fine_vnd,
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
      END::int AS overtime_hours,
      coalesce(a.fine_override, false) AS fine_override,
      coalesce(a.fine_override_reason, '') AS fine_override_reason,
      coalesce(a.note, '') AS note
    FROM public.attendance a
    JOIN target_sessions ts ON ts.id = a.session_id
    WHERE upper(btrim(a.mssv)) = upper(v_mssv)
  ),
  with_rank AS (
    SELECT
      d.*,
      CASE
        WHEN d.status = 'đi muộn' THEN d.late_fine_vnd
        WHEN d.status = 'vắng có phép' THEN 10000::bigint
        WHEN d.status = 'vắng không phép' THEN 100000::bigint
        ELSE 0::bigint
      END AS ranking_fine_vnd,
      CASE
        WHEN d.status = 'đi muộn' THEN
          'Đi muộn' || CASE WHEN d.late_minutes > 0 THEN ' +' || d.late_minutes || 'p' ELSE '' END
            || CASE WHEN d.fine_override THEN ' (Admin chỉnh' || CASE WHEN d.fine_override_reason <> '' THEN ': ' || d.fine_override_reason ELSE '' END || ')' ELSE '' END
        WHEN d.status = 'vắng có phép' THEN
          'Vắng có phép (+10k XH)' || CASE WHEN d.category <> '' THEN ' · ' || d.category ELSE '' END
            || CASE WHEN d.fine_override AND d.fine_override_reason <> '' THEN ' · ' || d.fine_override_reason ELSE '' END
        WHEN d.status = 'vắng không phép' THEN
          'Vắng không phép (+100k XH)'
            || CASE WHEN d.fine_override AND d.fine_override_reason <> '' THEN ' · ' || d.fine_override_reason ELSE '' END
        ELSE 'Có mặt đúng giờ'
      END AS reason_text
    FROM detailed d
  )
  SELECT
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'session_id', w.session_id,
          'session_name', w.session_name,
          'sess_date', to_char(w.sess_date, 'YYYY-MM-DD'),
          'checkin_at', w.checkin_at,
          'status', w.status,
          'category', w.category,
          'late_minutes', w.late_minutes,
          'late_fine_vnd', w.late_fine_vnd,
          'ranking_fine_vnd', w.ranking_fine_vnd,
          'overtime_hours', w.overtime_hours,
          'fine_override', w.fine_override,
          'fine_override_reason', w.fine_override_reason,
          'note', w.note,
          'reason_text', w.reason_text,
          'is_penalized', (w.status <> 'có mặt' OR w.ranking_fine_vnd > 0 OR w.late_fine_vnd > 0 OR w.overtime_hours > 0)
        )
        ORDER BY w.sess_date DESC, w.eff_start_at DESC
      ),
      '[]'::jsonb
    ),
    jsonb_build_object(
      'present_count', count(*) FILTER (WHERE w.status = 'có mặt'),
      'late_count', count(*) FILTER (WHERE w.status = 'đi muộn'),
      'excused_count', count(*) FILTER (WHERE w.status = 'vắng có phép'),
      'unexcused_count', count(*) FILTER (WHERE w.status = 'vắng không phép'),
      'total_fine_vnd', coalesce(sum(w.late_fine_vnd), 0),
      'ranking_fine_vnd', coalesce(sum(w.ranking_fine_vnd), 0),
      'overtime_hours', coalesce(sum(w.overtime_hours), 0)
    )
  INTO v_items, v_summary
  FROM with_rank w;

  RETURN jsonb_build_object(
    'ok', true,
    'mssv', v_mssv,
    'name', v_name,
    'from_date', to_char(v_from, 'YYYY-MM-DD'),
    'to_date', to_char(v_to, 'YYYY-MM-DD'),
    'summary', v_summary,
    'items', v_items
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.student_get_diligence_ranking(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_get_diligence_details(text, date, date) TO authenticated;

COMMIT;
