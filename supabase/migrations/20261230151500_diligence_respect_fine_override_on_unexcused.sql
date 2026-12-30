-- =====================================================================
-- TASK-090: Tôn trọng tiền phạt Admin đã chỉnh tay (fine_override = true)
-- khi sinh viên đang có trạng thái 'vắng không phép' trong BXH Chuyên cần
-- và modal Chi tiết lý do phạt (Admin & Sinh viên).
--
-- Quy tắc chuẩn:
--   Nếu status = 'vắng không phép' NHƯNG fine_override = true và total_fine_vnd < 100000:
--     + total_fine_vnd = 0     -> miễn phạt hoàn toàn: Phạt trễ = 0đ, Phạt XH = 0đ, không tính Vắng K.P
--     + 0 < total_fine_vnd < 100000 (VD: 4.000đ do quét lỗi lên trễ 4p)
--                              -> Phạt trễ = total_fine_vnd (4.000đ), Phạt XH = total_fine_vnd (4.000đ),
--                                 tính vào Đi muộn thay vì Vắng K.P (+100k)!
--   Chỉ khi status = 'vắng không phép' và (fine_override = false hoặc total_fine_vnd >= 100000)
--   mới tính Vắng K.P (+100.000đ vào Phạt XH).
-- =====================================================================

BEGIN;

-- 1) Cập nhật _calc_diligence_ranking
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
  normalized_att AS (
    SELECT
      a.mssv,
      a.id AS att_id,
      ts.sess_date,
      -- Trạng thái hiệu lực sau khi xét fine_override của Admin trên vắng không phép
      CASE
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) = 0 THEN 'có mặt'
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN 'đi muộn'
        ELSE a.status
      END AS eff_status,
      CASE
        WHEN a.status = 'đi muộn' THEN
          CASE
            WHEN coalesce(a.fine_override, false) THEN
              greatest(0, coalesce(a.total_fine_vnd, 0) - coalesce(a.early_leave_fine_vnd, 0))
            ELSE
              coalesce(a.late_fine_vnd, 0)
          END
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN
          coalesce(a.total_fine_vnd, 0)
        ELSE 0
      END::bigint AS eff_late_fine_vnd,
      coalesce(a.late_minutes, 0)::int AS raw_late_minutes,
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
      END::int AS eff_overtime_hours
    FROM public.attendance a
    JOIN target_sessions ts ON ts.id = a.session_id
  ),
  agg_base AS (
    SELECT
      st.mssv,
      st.name,
      count(n.att_id)::int AS records_count,
      count(*) FILTER (WHERE n.eff_status = 'có mặt')::int AS present_count,
      count(*) FILTER (WHERE n.eff_status = 'đi muộn')::int AS late_count,
      count(*) FILTER (WHERE n.eff_status IN ('có mặt', 'đi muộn'))::int AS attended_count,
      count(*) FILTER (WHERE n.eff_status = 'vắng có phép')::int AS excused_count,
      count(*) FILTER (WHERE n.eff_status = 'vắng không phép')::int AS unexcused_count,
      coalesce(sum(n.eff_late_fine_vnd), 0)::bigint AS late_fine_vnd,
      coalesce(sum(n.raw_late_minutes) FILTER (WHERE n.eff_status = 'đi muộn'), 0)::int AS total_late_minutes,
      coalesce(sum(n.eff_overtime_hours), 0)::int AS overtime_hours
    FROM public.students st
    LEFT JOIN normalized_att n ON n.mssv = st.mssv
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

-- 2) Cập nhật admin_get_student_diligence_details
CREATE OR REPLACE FUNCTION public.admin_get_student_diligence_details(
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
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_to date := coalesce(p_to, DATE '2026-12-21');
  v_from date := coalesce(p_from, DATE '2026-12-14');
  v_name text;
  v_items jsonb := '[]'::jsonb;
  v_summary jsonb := '{}'::jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Chỉ Admin mới có quyền xem chi tiết phạt.');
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
      CASE
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) = 0 THEN 'có mặt'
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN 'đi muộn'
        ELSE a.status
      END AS status,
      a.status AS raw_status,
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
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN
          coalesce(a.total_fine_vnd, 0)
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
        WHEN d.raw_status = 'vắng không phép' AND d.fine_override AND d.late_fine_vnd > 0 THEN
          'Admin chỉnh phạt trễ' || CASE WHEN d.fine_override_reason <> '' THEN ': ' || d.fine_override_reason ELSE '' END
        WHEN d.raw_status = 'vắng không phép' AND d.fine_override AND d.status = 'có mặt' THEN
          'Admin miễn phạt (0đ)' || CASE WHEN d.fine_override_reason <> '' THEN ': ' || d.fine_override_reason ELSE '' END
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

-- 3) Cập nhật student_get_diligence_details đồng bộ 100%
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
      CASE
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) = 0 THEN 'có mặt'
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN 'đi muộn'
        ELSE a.status
      END AS status,
      a.status AS raw_status,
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
        WHEN a.status = 'vắng không phép' AND coalesce(a.fine_override, false) AND coalesce(a.total_fine_vnd, 0) > 0 AND coalesce(a.total_fine_vnd, 0) < 100000 THEN
          coalesce(a.total_fine_vnd, 0)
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
        WHEN d.raw_status = 'vắng không phép' AND d.fine_override AND d.late_fine_vnd > 0 THEN
          'Admin chỉnh phạt trễ' || CASE WHEN d.fine_override_reason <> '' THEN ': ' || d.fine_override_reason ELSE '' END
        WHEN d.raw_status = 'vắng không phép' AND d.fine_override AND d.status = 'có mặt' THEN
          'Admin miễn phạt (0đ)' || CASE WHEN d.fine_override_reason <> '' THEN ': ' || d.fine_override_reason ELSE '' END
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

COMMIT;
