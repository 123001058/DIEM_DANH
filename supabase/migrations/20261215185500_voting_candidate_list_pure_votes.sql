-- Migration: 20261215185500_voting_candidate_list_pure_votes.sql
-- Description:
--   1. Cho phép Admin chọn danh sách ứng viên cụ thể cho từng đợt bầu chọn (VD: chọn 10 người -> lấy Top 8 cao phiếu nhất).
--   2. Kết quả bầu chọn sinh viên chỉ tính thuần theo số phiếu bầu của sinh viên, không trộn bảng chuyên cần vào kết quả bầu chọn.

BEGIN;

ALTER TABLE public.team_vote_rounds
  ADD COLUMN IF NOT EXISTS candidate_mssvs text[] DEFAULT NULL;

DROP FUNCTION IF EXISTS public.admin_create_vote_round(text, text, int, int, boolean, date, date);

CREATE OR REPLACE FUNCTION public.admin_create_vote_round(
  p_title text,
  p_description text DEFAULT '',
  p_top_n int DEFAULT 8,
  p_hours_open int DEFAULT 24,
  p_allow_self_vote boolean DEFAULT true,
  p_candidate_mssvs text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin_name text := 'Admin';
  v_title text := btrim(coalesce(p_title, ''));
  v_desc text := btrim(coalesce(p_description, ''));
  v_top_n int := greatest(1, least(30, coalesce(p_top_n, 8)));
  v_hours int := greatest(1, least(720, coalesce(p_hours_open, 24)));
  v_cands text[] := NULL;
  v_cand_count int := 0;
  v_row public.team_vote_rounds%rowtype;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền mở đợt bầu chọn.');
  END IF;

  IF p_candidate_mssvs IS NOT NULL THEN
    SELECT coalesce(array_agg(DISTINCT t ORDER BY t), NULL)
    INTO v_cands
    FROM (
      SELECT nullif(btrim(elem), '') AS t
      FROM unnest(p_candidate_mssvs) AS elem
    ) s
    WHERE t IS NOT NULL;
  END IF;

  v_cand_count := coalesce(array_length(v_cands, 1), 0);
  IF v_cand_count = 0 THEN
    v_cands := NULL;
  END IF;

  IF v_title = '' THEN
    v_title := 'Bầu chọn Top ' || v_top_n ||
               CASE WHEN v_cands IS NOT NULL THEN '/' || v_cand_count || ' ứng viên' ELSE ' ra sân thi đấu' END ||
               ' (' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY') || ')';
  END IF;

  SELECT coalesce(nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
    INTO v_admin_name
  FROM public.profiles p WHERE p.user_id = v_uid;

  INSERT INTO public.team_vote_rounds (
    title, description, top_n, allow_self_vote, candidate_mssvs, is_open, is_published,
    opens_at, closes_at, created_by
  )
  VALUES (
    v_title, v_desc, v_top_n, coalesce(p_allow_self_vote, true), v_cands, true, false,
    now(), now() + make_interval(hours => v_hours), v_admin_name
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_voting_overview()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_eligible_count int := 0;
  v_all_candidates jsonb := '[]'::jsonb;
  v_round_candidates jsonb;
  v_rounds jsonb := '[]'::jsonb;
  v_r record;
  v_my_vote jsonb;
  v_voted_count int;
  v_leaderboard jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT count(*)::int INTO v_eligible_count
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true;

  SELECT coalesce(
    jsonb_agg(jsonb_build_object('mssv', s.mssv, 'name', s.name) ORDER BY s.name ASC),
    '[]'::jsonb
  )
  INTO v_all_candidates
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true;

  FOR v_r IN
    SELECT *
    FROM public.team_vote_rounds
    WHERE is_open = true OR is_published = true
    ORDER BY (is_open AND now() BETWEEN opens_at AND closes_at) DESC, created_at DESC
    LIMIT 10
  LOOP
    SELECT jsonb_build_object(
      'candidate_mssv', v.candidate_mssv,
      'candidate_name', coalesce((SELECT s.name FROM public.students s WHERE s.mssv = v.candidate_mssv LIMIT 1), v.candidate_mssv),
      'note', v.note,
      'voted_at', v.voted_at,
      'updated_at', v.updated_at
    )
    INTO v_my_vote
    FROM public.team_votes v
    WHERE v.round_id = v_r.id AND v.voter_mssv = v_mssv;

    SELECT count(*)::int INTO v_voted_count
    FROM public.team_votes v
    WHERE v.round_id = v_r.id;

    IF v_r.candidate_mssvs IS NOT NULL AND array_length(v_r.candidate_mssvs, 1) IS NOT NULL THEN
      SELECT coalesce(
        jsonb_agg(jsonb_build_object('mssv', s.mssv, 'name', s.name) ORDER BY s.name ASC),
        '[]'::jsonb
      )
      INTO v_round_candidates
      FROM public.students s
      WHERE coalesce(s.is_active, true) = true
        AND s.mssv = ANY(v_r.candidate_mssvs);
    ELSE
      v_round_candidates := v_all_candidates;
    END IF;

    v_leaderboard := NULL;
    IF v_r.is_published THEN
      WITH counts AS (
        SELECT
          s.mssv,
          s.name,
          count(v.id)::int AS vote_count
        FROM public.students s
        LEFT JOIN public.team_votes v
          ON v.round_id = v_r.id AND v.candidate_mssv = s.mssv
        WHERE coalesce(s.is_active, true) = true
          AND (
            v_r.candidate_mssvs IS NULL
            OR array_length(v_r.candidate_mssvs, 1) IS NULL
            OR s.mssv = ANY(v_r.candidate_mssvs)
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
        SELECT vote_count AS cut_val FROM ranked WHERE rank = v_r.top_n LIMIT 1
      )
      SELECT coalesce(
        jsonb_agg(
          jsonb_build_object(
            'rank', rk.rank,
            'mssv', rk.mssv,
            'name', rk.name,
            'vote_count', rk.vote_count,
            'is_top_n', (rk.rank <= v_r.top_n AND rk.vote_count > 0),
            'is_tie_at_cutoff', (
              (SELECT cut_val FROM cutoff) IS NOT NULL
              AND (SELECT cut_val FROM cutoff) > 0
              AND rk.vote_count = (SELECT cut_val FROM cutoff)
              AND (SELECT count(*) FROM ranked WHERE vote_count = (SELECT cut_val FROM cutoff) AND rank > v_r.top_n) > 0
            )
          )
          ORDER BY rk.rank ASC
        ),
        '[]'::jsonb
      )
      INTO v_leaderboard
      FROM ranked rk;
    END IF;

    v_rounds := v_rounds || jsonb_build_array(
      jsonb_build_object(
        'id', v_r.id,
        'title', v_r.title,
        'description', v_r.description,
        'top_n', v_r.top_n,
        'allow_self_vote', v_r.allow_self_vote,
        'candidate_count', jsonb_array_length(v_round_candidates),
        'candidates', v_round_candidates,
        'is_open', v_r.is_open,
        'is_accepting_votes', (v_r.is_open AND now() BETWEEN v_r.opens_at AND v_r.closes_at),
        'is_published', v_r.is_published,
        'opens_at', v_r.opens_at,
        'closes_at', v_r.closes_at,
        'voted_count', v_voted_count,
        'eligible_count', v_eligible_count,
        'my_vote', v_my_vote,
        'leaderboard', v_leaderboard
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'mssv', v_mssv,
    'candidates', v_all_candidates,
    'rounds', v_rounds,
    'server_now', now()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.student_cast_team_vote(
  p_round_id uuid,
  p_candidate_mssv text,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_cand_mssv text := btrim(coalesce(p_candidate_mssv, ''));
  v_cand_name text;
  v_note text := left(btrim(coalesce(p_note, '')), 200);
  v_round public.team_vote_rounds%rowtype;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT * INTO v_round FROM public.team_vote_rounds WHERE id = p_round_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt bầu chọn.');
  END IF;

  IF NOT v_round.is_open OR now() < v_round.opens_at OR now() > v_round.closes_at THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt bầu chọn này đã đóng hoặc hết thời gian bỏ phiếu.');
  END IF;

  IF v_cand_mssv = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Vui lòng chọn 1 thành viên để bầu.');
  END IF;

  IF NOT v_round.allow_self_vote AND v_cand_mssv = v_mssv THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt này không cho phép tự bầu cho bản thân.');
  END IF;

  IF v_round.candidate_mssvs IS NOT NULL
     AND array_length(v_round.candidate_mssvs, 1) IS NOT NULL
     AND NOT (v_cand_mssv = ANY(v_round.candidate_mssvs)) THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Thành viên này không nằm trong danh sách ứng viên của đợt bầu chọn.');
  END IF;

  SELECT s.name INTO v_cand_name
  FROM public.students s
  WHERE s.mssv = v_cand_mssv AND coalesce(s.is_active, true) = true
  LIMIT 1;

  IF v_cand_name IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Thành viên được chọn không nằm trong danh sách hoạt động.');
  END IF;

  INSERT INTO public.team_votes (round_id, voter_mssv, candidate_mssv, note, voted_at, updated_at)
  VALUES (p_round_id, v_mssv, v_cand_mssv, v_note, now(), now())
  ON CONFLICT (round_id, voter_mssv) DO UPDATE SET
    candidate_mssv = excluded.candidate_mssv,
    note = excluded.note,
    updated_at = now();

  RETURN jsonb_build_object(
    'ok', true,
    'candidate_mssv', v_cand_mssv,
    'candidate_name', v_cand_name,
    'message', format('Đã ghi nhận phiếu bầu của bạn cho %s (%s).', v_cand_name, v_cand_mssv)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_voting_dashboard(
  p_round_id uuid DEFAULT NULL,
  p_diligence_from date DEFAULT NULL,
  p_diligence_to date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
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
      (SELECT count(*)::int FROM public.team_votes tv WHERE tv.round_id = rd.id) AS vote_count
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

  v_to := coalesce(p_diligence_to, v_selected.diligence_to, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date);
  v_from := coalesce(p_diligence_from, v_selected.diligence_from, v_to - 30);

  v_diligence := public._calc_diligence_ranking(v_from, v_to);

  SELECT coalesce(sum((elem->>'total_fine_vnd')::bigint), 0)
  INTO v_total_fund
  FROM jsonb_array_elements(v_diligence) AS elem;

  IF v_selected.id IS NOT NULL THEN
    WITH counts AS (
      SELECT
        s.mssv,
        s.name,
        count(v.id)::int AS vote_count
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

    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'mssv', s.mssv,
          'name', s.name,
          'has_voted', (v.id IS NOT NULL),
          'candidate_mssv', v.candidate_mssv,
          'candidate_name', cand.name,
          'note', coalesce(v.note, ''),
          'voted_at', coalesce(v.updated_at, v.voted_at)
        )
        ORDER BY (v.id IS NOT NULL) DESC, s.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_voters
    FROM public.students s
    LEFT JOIN public.team_votes v
      ON v.round_id = v_selected.id AND v.voter_mssv = s.mssv
    LEFT JOIN public.students cand
      ON cand.mssv = v.candidate_mssv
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
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_vote_round(text, text, int, int, boolean, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_voting_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_cast_team_vote(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_voting_dashboard(uuid, date, date) TO authenticated;

COMMIT;
