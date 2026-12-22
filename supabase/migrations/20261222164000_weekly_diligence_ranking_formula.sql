-- =====================================================================
-- TASK-082: Công thức Bảng xếp hạng Chuyên cần tuần
-- - Loại trừ Admin Nguyễn Khánh Hòa (123001058).
-- - Không tính Checkout (early_leave / early_leave_fine_vnd).
-- - Tiền phạt thực tế (total_fine_vnd): CHỈ tính tiền phạt đi trễ như cũ
--   (vắng có phép = 0đ, vắng không phép = 0đ).
-- - Mức phạt xét xếp hạng (ranking_fine_vnd):
--     ranking_fine_vnd = Tiền phạt đi trễ
--                      + (Vắng có phép * 10.000đ)
--                      + (Vắng không phép * 100.000đ)
--   (Khoản +10k có phép và +100k vắng K.phép chỉ tính vào xếp hạng,
--    KHÔNG cộng vào tiền phạt thực tế total_fine_vnd / total_fund_vnd).
-- - Sắp xếp: ranking_fine_vnd ASC (thấp nhất là hạng cao nhất #1).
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
    SELECT s.id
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
      coalesce(sum(coalesce(a.late_minutes, 0)) FILTER (WHERE a.status = 'đi muộn'), 0)::int AS total_late_minutes
    FROM public.students st
    LEFT JOIN public.attendance a
      ON a.mssv = st.mssv
     AND a.session_id IN (SELECT id FROM target_sessions)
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

CREATE OR REPLACE FUNCTION public.admin_get_voting_dashboard(
  p_round_id uuid DEFAULT NULL::uuid,
  p_diligence_from date DEFAULT NULL::date,
  p_diligence_to date DEFAULT NULL::date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_selected_id uuid := p_round_id;
  v_selected public.team_vote_rounds%rowtype;
  v_rounds jsonb := '[]'::jsonb;
  v_leaderboard jsonb := '[]'::jsonb;
  v_voters jsonb := '[]'::jsonb;
  v_students jsonb := '[]'::jsonb;
  v_diligence jsonb := '[]'::jsonb;
  v_from date;
  v_to date;
  v_total_fund bigint := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xem bảng điều khiển bầu chọn.');
  END IF;

  SELECT coalesce(
    jsonb_agg(jsonb_build_object('mssv', s.mssv, 'name', s.name) ORDER BY s.name ASC),
    '[]'::jsonb
  )
  INTO v_students
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true;

  SELECT coalesce(
    jsonb_agg(
      (to_jsonb(r) || jsonb_build_object('vote_count', r.vote_count))
      ORDER BY r.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rounds
  FROM (
    SELECT
      rd.*,
      (SELECT count(DISTINCT tv.voter_mssv)::int FROM public.team_votes tv WHERE tv.round_id = rd.id) AS vote_count
    FROM public.team_vote_rounds rd
    ORDER BY rd.created_at DESC
    LIMIT 30
  ) r;

  IF v_selected_id IS NULL THEN
    SELECT id INTO v_selected_id
    FROM public.team_vote_rounds
    ORDER BY (is_open AND now() BETWEEN opens_at AND closes_at) DESC, created_at DESC
    LIMIT 1;
  END IF;

  IF v_selected_id IS NOT NULL THEN
    SELECT * INTO v_selected FROM public.team_vote_rounds WHERE id = v_selected_id;
  END IF;

  v_to := coalesce(p_diligence_to, v_selected.diligence_to, DATE '2026-12-21');
  v_from := coalesce(p_diligence_from, v_selected.diligence_from, DATE '2026-12-14');
  IF v_from > v_to THEN
    v_from := v_to;
  END IF;

  IF v_selected.id IS NOT NULL AND (p_diligence_from IS NOT NULL OR p_diligence_to IS NOT NULL) THEN
    UPDATE public.team_vote_rounds
    SET diligence_from = v_from,
        diligence_to = v_to
    WHERE id = v_selected.id;
    v_selected.diligence_from := v_from;
    v_selected.diligence_to := v_to;
  END IF;

  v_diligence := public._calc_diligence_ranking(v_from, v_to);

  -- Tổng tiền phạt thực tế toàn đội trong kỳ (chỉ gồm phạt đi trễ; KHÔNG cộng 10k có phép & 100k vắng K.P)
  SELECT coalesce(sum((elem->>'total_fine_vnd')::bigint), 0)
  INTO v_total_fund
  FROM jsonb_array_elements(v_diligence) AS elem;

  IF v_selected.id IS NOT NULL THEN
    WITH counts AS (
      SELECT
        s.mssv,
        s.name,
        count(DISTINCT v.voter_mssv)::int AS vote_count
      FROM public.students s
      LEFT JOIN public.team_votes v
        ON v.round_id = v_selected.id AND v.candidate_mssv = s.mssv
      WHERE coalesce(s.is_active, true) = true
        AND (
          v_selected.candidate_mssvs IS NULL
          OR array_length(v_selected.candidate_mssvs, 1) IS NULL
          OR s.mssv = ANY(v_selected.candidate_mssvs)
        )
      GROUP BY s.mssv, s.name
    ),
    ranked AS (
      SELECT
        *,
        row_number() OVER (ORDER BY vote_count DESC, name ASC)::int AS rank
      FROM counts
    ),
    cutoff AS (
      SELECT vote_count AS cut_val FROM ranked WHERE rank = v_selected.top_n LIMIT 1
    )
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'rank', rk.rank,
          'mssv', rk.mssv,
          'name', rk.name,
          'vote_count', rk.vote_count,
          'is_top_n', (rk.rank <= v_selected.top_n AND rk.vote_count > 0),
          'is_tie_at_cutoff', (
            (SELECT cut_val FROM cutoff) IS NOT NULL
            AND (SELECT cut_val FROM cutoff) > 0
            AND rk.vote_count = (SELECT cut_val FROM cutoff)
            AND (SELECT count(*) FROM ranked WHERE vote_count = (SELECT cut_val FROM cutoff) AND rank > v_selected.top_n) > 0
          )
        )
        ORDER BY rk.rank ASC
      ),
      '[]'::jsonb
    )
    INTO v_leaderboard
    FROM ranked rk;

    WITH voter_summary AS (
      SELECT
        v.voter_mssv,
        max(coalesce(v.updated_at, v.voted_at)) AS last_voted_at
      FROM public.team_votes v
      WHERE v.round_id = v_selected.id
      GROUP BY v.voter_mssv
    )
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'mssv', s.mssv,
          'name', s.name,
          'has_voted', (vs.voter_mssv IS NOT NULL),
          'voted_at', vs.last_voted_at
        )
        ORDER BY (vs.voter_mssv IS NOT NULL) DESC, s.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_voters
    FROM public.students s
    LEFT JOIN voter_summary vs ON vs.voter_mssv = s.mssv
    WHERE coalesce(s.is_active, true) = true;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'selected_round_id', v_selected.id,
    'selected_round', CASE WHEN v_selected.id IS NOT NULL THEN to_jsonb(v_selected) ELSE NULL END,
    'rounds', v_rounds,
    'students', v_students,
    'leaderboard', v_leaderboard,
    'voters', v_voters,
    'diligence', v_diligence,
    'diligence_from', v_from,
    'diligence_to', v_to,
    'total_fund_vnd', v_total_fund,
    'server_now', now()
  );
END;
$function$;
