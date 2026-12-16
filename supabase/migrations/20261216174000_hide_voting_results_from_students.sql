-- Migration: 20261216174000_hide_voting_results_from_students.sql
-- Description:
--   Ẩn hoàn toàn bảng kết quả / số phiếu bầu khỏi giao diện & API của sinh viên.
--   Chỉ Admin (qua admin_get_voting_dashboard) mới xem được số phiếu và bảng xếp hạng.
--   Đặt lại is_published = false cho các đợt bầu chọn hiện có để đồng bộ trạng thái.

BEGIN;

UPDATE public.team_vote_rounds
SET is_published = false
WHERE is_published = true;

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
    WHERE is_open = true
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

    -- Sinh viên tuyệt đối không được xem số phiếu / bảng xếp hạng bầu chọn.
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
        'is_published', false,
        'opens_at', v_r.opens_at,
        'closes_at', v_r.closes_at,
        'voted_count', v_voted_count,
        'eligible_count', v_eligible_count,
        'my_votes', v_my_votes,
        'my_vote', CASE WHEN jsonb_array_length(v_my_votes) > 0 THEN v_my_votes->0 ELSE NULL END,
        'leaderboard', NULL
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'mssv', v_mssv,
    'candidates', v_all_candidates,
    'rounds', v_rounds
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_student_voting_overview() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_voting_overview() TO authenticated;

COMMIT;
