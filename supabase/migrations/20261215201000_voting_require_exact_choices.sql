-- Migration: 20261215201000_voting_require_exact_choices.sql
-- Description:
--   Bắt buộc mỗi thành viên phải chọn ĐỦ số lượng quy định (mặc định đủ 10 người)
--   mới được xác nhận gửi phiếu bầu (không cho phép tích 1 người rồi gửi).
--   Đồng thời điều hướng RPC cũ student_cast_team_vote qua student_cast_team_votes để tránh lách luật.

BEGIN;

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
  v_eligible_pool int := 0;
  v_required int := 1;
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

  -- Tính số ứng viên hợp lệ tối đa mà người này có thể chọn
  SELECT count(*)::int INTO v_eligible_pool
  FROM public.students s
  WHERE coalesce(s.is_active, true) = true
    AND (v_round.candidate_mssvs IS NULL OR array_length(v_round.candidate_mssvs, 1) IS NULL OR s.mssv = ANY(v_round.candidate_mssvs))
    AND (v_round.allow_self_vote OR s.mssv <> v_mssv);

  v_required := least(greatest(1, coalesce(v_round.max_choices, 10)), greatest(1, v_eligible_pool));

  SELECT coalesce(array_agg(DISTINCT t ORDER BY t), ARRAY[]::text[])
  INTO v_cands
  FROM (
    SELECT nullif(btrim(elem), '') AS t
    FROM unnest(coalesce(p_candidate_mssvs, ARRAY[]::text[])) AS elem
  ) s
  WHERE t IS NOT NULL;

  v_cand_count := coalesce(array_length(v_cands, 1), 0);
  IF v_cand_count < v_required THEN
    RETURN jsonb_build_object(
      'ok', false,
      'message', format('Bạn phải chọn đủ %s thành viên trước khi xác nhận (hiện mới chọn %s/%s).', v_required, v_cand_count, v_required)
    );
  END IF;

  IF v_cand_count > v_required THEN
    RETURN jsonb_build_object(
      'ok', false,
      'message', format('Mỗi thành viên chỉ được chọn đúng %s người.', v_required)
    );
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
    'message', format('Đã ghi nhận phiếu bầu của bạn cho đủ %s thành viên.', v_cand_count)
  );
END;
$$;

-- Điều hướng RPC cũ (1 ứng viên) sang RPC mới để không thể lách luật gửi 1 phiếu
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
BEGIN
  RETURN public.student_cast_team_votes(
    p_round_id,
    CASE WHEN nullif(btrim(coalesce(p_candidate_mssv, '')), '') IS NULL
         THEN ARRAY[]::text[]
         ELSE ARRAY[btrim(p_candidate_mssv)]
    END,
    p_note
  );
END;
$$;

REVOKE ALL ON FUNCTION public.student_cast_team_votes(uuid, text[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_cast_team_votes(uuid, text[], text) TO authenticated;
REVOKE ALL ON FUNCTION public.student_cast_team_vote(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_cast_team_vote(uuid, text, text) TO authenticated;

COMMIT;
