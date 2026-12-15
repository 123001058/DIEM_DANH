-- Migration: 20261215192500_voting_multi_select_10_and_anonymous_voters.sql
-- Description:
--   1. Cho phép mỗi thành viên bầu chọn nhiều người trong 1 đợt (mặc định tối đa 10 người: max_choices = 10).
--   2. Ẩn danh hoàn toàn bảng "Chi tiết ai đã bầu / chưa bầu" bên Admin (chỉ hiện trạng thái Đã bầu / Chưa bầu + thời gian,
--      không trả về candidate_mssv / candidate_name của từng người bầu).

BEGIN;

-- 1. Thêm cột max_choices (mặc định 10 người/phiếu) và đổi ràng buộc unique sang (round_id, voter_mssv, candidate_mssv)
ALTER TABLE public.team_vote_rounds
  ADD COLUMN IF NOT EXISTS max_choices int NOT NULL DEFAULT 10 CHECK (max_choices BETWEEN 1 AND 30);

UPDATE public.team_vote_rounds
SET max_choices = 10
WHERE is_open = true;

ALTER TABLE public.team_votes
  DROP CONSTRAINT IF EXISTS team_votes_round_id_voter_mssv_key;

ALTER TABLE public.team_votes
  DROP CONSTRAINT IF EXISTS team_votes_round_voter_candidate_key;

ALTER TABLE public.team_votes
  ADD CONSTRAINT team_votes_round_voter_candidate_key UNIQUE (round_id, voter_mssv, candidate_mssv);

-- 2. Cập nhật admin_create_vote_round hỗ trợ p_max_choices (mặc định 10)
DROP FUNCTION IF EXISTS public.admin_create_vote_round(text, text, int, int, boolean, text[]);

CREATE OR REPLACE FUNCTION public.admin_create_vote_round(
  p_title text,
  p_description text DEFAULT '',
  p_top_n int DEFAULT 8,
  p_hours_open int DEFAULT 24,
  p_allow_self_vote boolean DEFAULT true,
  p_candidate_mssvs text[] DEFAULT NULL,
  p_max_choices int DEFAULT 10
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
  v_max_choices int := greatest(1, least(30, coalesce(p_max_choices, 10)));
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
    title, description, top_n, max_choices, allow_self_vote, candidate_mssvs, is_open, is_published,
    opens_at, closes_at, created_by
  )
  VALUES (
    v_title, v_desc, v_top_n, v_max_choices, coalesce(p_allow_self_vote, true), v_cands, true, false,
    now(), now() + make_interval(hours => v_hours), v_admin_name
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_row));
END;
$$;

-- 3. RPC mới cho phép bỏ phiếu chọn nhiều người (1..max_choices)
CREATE OR REPLACE FUNCTION public.student_cast_team_votes(
  p_round_id uuid,
  p_candidate_mssvs text[],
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
  v_note text := left(btrim(coalesce(p_note, '')), 200);
  v_round public.team_vote_rounds%rowtype;
  v_cands text[];
  v_cand_count int := 0;
  v_valid_count int := 0;
  v_cand text;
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

  SELECT coalesce(array_agg(DISTINCT t ORDER BY t), ARRAY[]::text[])
  INTO v_cands
  FROM (
    SELECT nullif(btrim(elem), '') AS t
    FROM unnest(coalesce(p_candidate_mssvs, ARRAY[]::text[])) AS elem
  ) s
  WHERE t IS NOT NULL;

  v_cand_count := coalesce(array_length(v_cands, 1), 0);
  IF v_cand_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Vui lòng chọn ít nhất 1 thành viên để bầu.');
  END IF;

  IF v_cand_count > v_round.max_choices THEN
    RETURN jsonb_build_object('ok', false, 'message', format('Mỗi thành viên chỉ được chọn tối đa %s người.', v_round.max_choices));
  END IF;

  IF NOT v_round.allow_self_vote AND (v_mssv = ANY(v_cands)) THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt này không cho phép tự bầu cho bản thân.');
  END IF;

  IF v_round.candidate_mssvs IS NOT NULL AND array_length(v_round.candidate_mssvs, 1) IS NOT NULL THEN
    FOREACH v_cand IN ARRAY v_cands LOOP
      IF NOT (v_cand = ANY(v_round.candidate_mssvs)) THEN
        RETURN jsonb_build_object('ok', false, 'message', format('Thành viên %s không nằm trong danh sách ứng viên của đợt này.', v_cand));
      END IF;
    END LOOP;
  END IF;

  SELECT count(*)::int INTO v_valid_count
  FROM public.students s
  WHERE s.mssv = ANY(v_cands) AND coalesce(s.is_active, true) = true;

  IF v_valid_count <> v_cand_count THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Có thành viên được chọn không nằm trong danh sách hoạt động.');
  END IF;

  DELETE FROM public.team_votes
  WHERE round_id = p_round_id AND voter_mssv = v_mssv;

  INSERT INTO public.team_votes (round_id, voter_mssv, candidate_mssv, note, voted_at, updated_at)
  SELECT p_round_id, v_mssv, cand, v_note, now(), now()
  FROM unnest(v_cands) AS cand;

  RETURN jsonb_build_object(
    'ok', true,
    'chosen_count', v_cand_count,
    'message', format('Đã ghi nhận phiếu bầu của bạn cho %s thành viên.', v_cand_count)
  );
END;
$$;

-- 4. Cập nhật get_student_voting_overview: trả về max_choices, my_votes (mảng) và voted_count = số người đã bầu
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
  v_my_votes jsonb;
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
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'candidate_mssv', v.candidate_mssv,
          'candidate_name', coalesce((SELECT s.name FROM public.students s WHERE s.mssv = v.candidate_mssv LIMIT 1), v.candidate_mssv),
          'updated_at', v.updated_at
        )
        ORDER BY v.candidate_mssv ASC
      ),
      '[]'::jsonb
    )
    INTO v_my_votes
    FROM public.team_votes v
    WHERE v.round_id = v_r.id AND v.voter_mssv = v_mssv;

    SELECT count(DISTINCT v.voter_mssv)::int INTO v_voted_count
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
          count(DISTINCT v.voter_mssv)::int AS vote_count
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
        'max_choices', v_r.max_choices,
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
        'my_votes', v_my_votes,
        'my_vote', CASE WHEN jsonb_array_length(v_my_votes) > 0 THEN v_my_votes->0 ELSE NULL END,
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

-- 5. Cập nhật admin_get_voting_dashboard: ẨN DANH hoàn toàn bảng voters (không trả candidate_mssv/candidate_name)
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

    -- Ẩn danh hoàn toàn: chỉ báo đã bỏ phiếu hay chưa + thời gian, KHÔNG lộ đã bầu cho ai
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
$$;

GRANT EXECUTE ON FUNCTION public.admin_create_vote_round(text, text, int, int, boolean, text[], int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_cast_team_votes(uuid, text[], text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_student_voting_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_voting_dashboard(uuid, date, date) TO authenticated;

COMMIT;
