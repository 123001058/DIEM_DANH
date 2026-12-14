-- Migration: 20261214173000_robocon_quiz_v11_80q_and_knockout.sql
-- Description:
--   1. Thêm cơ chế Câu điểm liệt (is_knockout — Cờ đỏ) cho ngân hàng câu hỏi & kết quả chấm bài (knockout_failed).
--      Snapshot is_knockout ngay lúc bắt đầu bài làm để giữ nguyên lịch sử cho các bài thi cũ (60 câu).
--   2. Mở rộng ngân hàng từ 60 câu -> 80 câu chuẩn ABU Robocon 2027 Rulebook V1.1 & Appendix V1.1
--      (bổ sung nhân sự 3 SV chính thức + tối đa 3 Pit Crew khi setup, vai trò trên sân, L1 Perimeter Barrier 30x50mm,
--       quy tắc Transfer/Mustika/Sky/Carry Limit/Unsportsmanlike Conduct...).
--   3. Gắn cờ đỏ (is_knockout = true) cho nhóm câu dễ/nền tảng bắt buộc phải biết khi ra sân.

BEGIN;

-- ==========================================================
-- 1. SCHEMA UPDATES (Tương thích ngược 100%)
-- ==========================================================

ALTER TABLE public.robocon_quiz_questions
  ADD COLUMN IF NOT EXISTS is_knockout boolean NOT NULL DEFAULT false;

ALTER TABLE public.robocon_quiz_attempts
  ADD COLUMN IF NOT EXISTS knockout_failed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS knockout_wrong_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS knockout_total_count int NOT NULL DEFAULT 0;

-- ==========================================================
-- 2. RPC UPDATES — HỖ TRỢ CÂU ĐIỂM LIỆT (KNOCKOUT)
-- ==========================================================

CREATE OR REPLACE FUNCTION public._robocon_quiz_build_client_questions(p_snapshot jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT coalesce(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'question_id', item->>'question_id',
          'code', item->>'code',
          'category', item->>'category',
          'difficulty', item->>'difficulty',
          'is_knockout', coalesce((item->>'is_knockout')::boolean, false),
          'question_text', item->>'question_text',
          'image_url', item->>'image_url',
          'options', item->'options'
        )
        ORDER BY ord
      )
      FROM jsonb_array_elements(coalesce(p_snapshot, '[]'::jsonb)) WITH ORDINALITY AS t(item, ord)
    ),
    '[]'::jsonb
  );
$$;

CREATE OR REPLACE FUNCTION public._robocon_quiz_finalize_and_review(
  p_attempt_id uuid,
  p_answers jsonb DEFAULT NULL,
  p_target_status text DEFAULT 'submitted'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_attempt public.robocon_quiz_attempts%rowtype;
  v_answers jsonb;
  v_item jsonb;
  v_qid uuid;
  v_q public.robocon_quiz_questions%rowtype;
  v_chosen_raw text;
  v_chosen_idx int;
  v_orig_idx int;
  v_correct_display_idx int;
  v_is_correct boolean;
  v_is_knockout boolean;
  v_score int := 0;
  v_total int := 0;
  v_ko_total int := 0;
  v_ko_wrong int := 0;
  v_ko_failed boolean := false;
  v_pct numeric := 0;
  v_review jsonb := '[]'::jsonb;
  v_i int;
BEGIN
  SELECT * INTO v_attempt
  FROM public.robocon_quiz_attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy bài làm.');
  END IF;

  IF p_answers IS NOT NULL AND jsonb_typeof(p_answers) = 'object' THEN
    v_answers := coalesce(v_attempt.answers, '{}'::jsonb) || p_answers;
  ELSE
    v_answers := coalesce(v_attempt.answers, '{}'::jsonb);
  END IF;

  v_total := jsonb_array_length(coalesce(v_attempt.questions_snapshot, '[]'::jsonb));

  FOR v_item IN
    SELECT elem
    FROM jsonb_array_elements(coalesce(v_attempt.questions_snapshot, '[]'::jsonb)) WITH ORDINALITY AS t(elem, ord)
    ORDER BY ord
  LOOP
    v_qid := (v_item->>'question_id')::uuid;
    SELECT * INTO v_q FROM public.robocon_quiz_questions WHERE id = v_qid;

    v_chosen_raw := v_answers ->> (v_qid::text);
    IF v_chosen_raw ~ '^[0-3]$' THEN
      v_chosen_idx := v_chosen_raw::int;
    ELSE
      v_chosen_idx := NULL;
    END IF;

    v_orig_idx := NULL;
    IF v_chosen_idx IS NOT NULL AND v_item ? 'option_order' THEN
      v_orig_idx := (v_item->'option_order'->>v_chosen_idx)::int;
    END IF;

    v_correct_display_idx := NULL;
    IF FOUND AND v_item ? 'option_order' THEN
      FOR v_i IN 0..3 LOOP
        IF (v_item->'option_order'->>v_i)::int = v_q.correct_index THEN
          v_correct_display_idx := v_i;
          EXIT;
        END IF;
      END LOOP;
    END IF;

    v_is_correct := (FOUND AND v_orig_idx IS NOT NULL AND v_orig_idx = v_q.correct_index);
    IF v_is_correct THEN
      v_score := v_score + 1;
    END IF;

    -- Đọc is_knockout từ snapshot lúc làm bài (các bài thi cũ không có key này sẽ mặc định false -> giữ nguyên lịch sử)
    v_is_knockout := coalesce((v_item->>'is_knockout')::boolean, false);
    IF v_is_knockout THEN
      v_ko_total := v_ko_total + 1;
      IF NOT v_is_correct THEN
        v_ko_wrong := v_ko_wrong + 1;
      END IF;
    END IF;

    v_review := v_review || jsonb_build_array(
      jsonb_build_object(
        'question_id', v_qid::text,
        'code', coalesce(v_item->>'code', ''),
        'category', coalesce(v_item->>'category', ''),
        'difficulty', coalesce(v_item->>'difficulty', 'medium'),
        'is_knockout', v_is_knockout,
        'question_text', coalesce(v_item->>'question_text', ''),
        'image_url', coalesce(nullif(v_item->>'image_url', ''), v_q.image_url),
        'options', coalesce(v_item->'options', '[]'::jsonb),
        'chosen_index', v_chosen_idx,
        'correct_display_index', v_correct_display_idx,
        'is_correct', v_is_correct,
        'explanation', coalesce(v_q.explanation, ''),
        'rule_reference', coalesce(v_q.rule_reference, '')
      )
    );
  END LOOP;

  v_ko_failed := (v_ko_wrong > 0);

  IF v_attempt.status = 'in_progress' THEN
    UPDATE public.robocon_quiz_attempts
    SET
      answers = v_answers,
      score = v_score,
      total_questions = v_total,
      knockout_failed = v_ko_failed,
      knockout_wrong_count = v_ko_wrong,
      knockout_total_count = v_ko_total,
      status = CASE WHEN p_target_status IN ('submitted', 'expired') THEN p_target_status ELSE 'submitted' END,
      submitted_at = coalesce(submitted_at, now())
    WHERE id = p_attempt_id
    RETURNING * INTO v_attempt;
  END IF;

  v_pct := CASE WHEN v_attempt.total_questions > 0 THEN round((v_attempt.score::numeric * 100.0) / v_attempt.total_questions, 1) ELSE 0 END;

  RETURN jsonb_build_object(
    'ok', true,
    'attempt_id', v_attempt.id,
    'round_id', v_attempt.round_id,
    'mssv', v_attempt.mssv,
    'status', v_attempt.status,
    'score', v_attempt.score,
    'total_questions', v_attempt.total_questions,
    'percentage', v_pct,
    'knockout_failed', coalesce(v_attempt.knockout_failed, false),
    'knockout_wrong_count', coalesce(v_attempt.knockout_wrong_count, 0),
    'knockout_total_count', coalesce(v_attempt.knockout_total_count, 0),
    'is_passed', (NOT coalesce(v_attempt.knockout_failed, false)) AND (v_pct >= 70),
    'started_at', v_attempt.started_at,
    'submitted_at', v_attempt.submitted_at,
    'review', v_review
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.start_robocon_quiz_attempt(p_round_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_round public.robocon_quiz_rounds%rowtype;
  v_attempt public.robocon_quiz_attempts%rowtype;
  v_active_count int := 0;
  v_take_count int := 0;
  v_snapshot jsonb := '[]'::jsonb;
  v_q record;
  v_order jsonb;
  v_shuffled_opts jsonb;
  v_idx int;
  v_expired_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT * INTO v_round FROM public.robocon_quiz_rounds WHERE id = p_round_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt kiểm tra.');
  END IF;

  IF NOT v_round.is_open OR now() < v_round.opens_at OR now() > v_round.closes_at THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt kiểm tra này đã đóng hoặc hết thời gian mở.');
  END IF;

  SELECT * INTO v_attempt
  FROM public.robocon_quiz_attempts
  WHERE round_id = p_round_id AND mssv = v_mssv;

  IF FOUND THEN
    IF v_attempt.status IN ('submitted', 'expired') THEN
      RETURN jsonb_build_object(
        'ok', false,
        'already_submitted', true,
        'attempt_id', v_attempt.id,
        'status', v_attempt.status,
        'score', v_attempt.score,
        'total_questions', v_attempt.total_questions,
        'knockout_failed', coalesce(v_attempt.knockout_failed, false),
        'message', 'Bạn đã hoàn thành lượt kiểm tra cho đợt này.'
      );
    END IF;

    IF now() > v_attempt.expires_at THEN
      v_expired_result := public._robocon_quiz_finalize_and_review(v_attempt.id, NULL, 'expired');
      RETURN jsonb_build_object(
        'ok', false,
        'expired', true,
        'attempt_id', v_attempt.id,
        'score', v_expired_result->'score',
        'total_questions', v_expired_result->'total_questions',
        'knockout_failed', v_expired_result->'knockout_failed',
        'message', 'Thời gian làm bài đã hết, hệ thống đã tự động chốt điểm.'
      );
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'resumed', true,
      'attempt_id', v_attempt.id,
      'round_id', v_round.id,
      'round_title', v_round.title,
      'category_filter', v_round.category_filter,
      'duration_minutes', v_round.duration_minutes,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'server_now', now(),
      'total_questions', v_attempt.total_questions,
      'answers', coalesce(v_attempt.answers, '{}'::jsonb),
      'questions', public._robocon_quiz_build_client_questions(v_attempt.questions_snapshot)
    );
  END IF;

  SELECT count(*)::int INTO v_active_count
  FROM public.robocon_quiz_questions
  WHERE is_active = true
    AND (v_round.category_filter IS NULL OR category = v_round.category_filter);

  IF v_active_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chưa có câu hỏi phù hợp trong ngân hàng cho đợt này. Liên hệ Admin.');
  END IF;

  v_take_count := LEAST(v_round.question_count, v_active_count);

  FOR v_q IN
    SELECT id, code, category, difficulty, is_knockout, question_text, image_url, options
    FROM public.robocon_quiz_questions
    WHERE is_active = true
      AND (v_round.category_filter IS NULL OR category = v_round.category_filter)
    ORDER BY random()
    LIMIT v_take_count
  LOOP
    SELECT jsonb_agg(idx ORDER BY random())
    INTO v_order
    FROM generate_series(0, jsonb_array_length(v_q.options) - 1) AS idx;

    v_shuffled_opts := '[]'::jsonb;
    FOR v_idx IN 0..(jsonb_array_length(v_order) - 1) LOOP
      v_shuffled_opts := v_shuffled_opts || jsonb_build_array(
        v_q.options -> ((v_order ->> v_idx)::int)
      );
    END LOOP;

    v_snapshot := v_snapshot || jsonb_build_array(
      jsonb_build_object(
        'question_id', v_q.id::text,
        'code', v_q.code,
        'category', v_q.category,
        'difficulty', v_q.difficulty,
        'is_knockout', coalesce(v_q.is_knockout, false),
        'question_text', v_q.question_text,
        'image_url', v_q.image_url,
        'options', v_shuffled_opts,
        'option_order', v_order
      )
    );
  END LOOP;

  INSERT INTO public.robocon_quiz_attempts (
    round_id, mssv, status, questions_snapshot, answers, score, total_questions, started_at, expires_at
  )
  VALUES (
    p_round_id,
    v_mssv,
    'in_progress',
    v_snapshot,
    '{}'::jsonb,
    0,
    v_take_count,
    now(),
    now() + make_interval(mins => v_round.duration_minutes)
  )
  ON CONFLICT (round_id, mssv) DO NOTHING
  RETURNING * INTO v_attempt;

  IF NOT FOUND THEN
    SELECT * INTO v_attempt
    FROM public.robocon_quiz_attempts
    WHERE round_id = p_round_id AND mssv = v_mssv;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'resumed', false,
    'attempt_id', v_attempt.id,
    'round_id', v_round.id,
    'round_title', v_round.title,
    'category_filter', v_round.category_filter,
    'duration_minutes', v_round.duration_minutes,
    'started_at', v_attempt.started_at,
    'expires_at', v_attempt.expires_at,
    'server_now', now(),
    'total_questions', v_attempt.total_questions,
    'answers', coalesce(v_attempt.answers, '{}'::jsonb),
    'questions', public._robocon_quiz_build_client_questions(v_attempt.questions_snapshot)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_student_quiz_overview()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_active_questions int := 0;
  v_rounds jsonb := '[]'::jsonb;
  v_history jsonb := '[]'::jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL OR btrim(v_mssv) = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Tài khoản chưa liên kết MSSV.');
  END IF;

  SELECT count(*)::int INTO v_active_questions
  FROM public.robocon_quiz_questions
  WHERE is_active = true;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'round_key', r.round_key,
        'title', r.title,
        'mode', r.mode,
        'category_filter', r.category_filter,
        'question_count', r.question_count,
        'duration_minutes', r.duration_minutes,
        'opens_at', r.opens_at,
        'closes_at', r.closes_at,
        'is_open', r.is_open,
        'attempt', CASE
          WHEN a.id IS NULL THEN NULL
          ELSE jsonb_build_object(
            'id', a.id,
            'status', a.status,
            'score', a.score,
            'total_questions', a.total_questions,
            'knockout_failed', coalesce(a.knockout_failed, false),
            'knockout_wrong_count', coalesce(a.knockout_wrong_count, 0),
            'knockout_total_count', coalesce(a.knockout_total_count, 0),
            'started_at', a.started_at,
            'expires_at', a.expires_at,
            'submitted_at', a.submitted_at
          )
        END
      )
      ORDER BY (r.mode = 'manual') DESC, r.opens_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rounds
  FROM public.robocon_quiz_rounds r
  LEFT JOIN public.robocon_quiz_attempts a
    ON a.round_id = r.id AND a.mssv = v_mssv
  WHERE r.is_open = true
    AND now() BETWEEN r.opens_at AND r.closes_at;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'attempt_id', a.id,
        'round_id', r.id,
        'round_title', r.title,
        'mode', r.mode,
        'category_filter', r.category_filter,
        'status', a.status,
        'score', a.score,
        'total_questions', a.total_questions,
        'percentage', CASE WHEN a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1) ELSE 0 END,
        'knockout_failed', coalesce(a.knockout_failed, false),
        'knockout_wrong_count', coalesce(a.knockout_wrong_count, 0),
        'knockout_total_count', coalesce(a.knockout_total_count, 0),
        'started_at', a.started_at,
        'submitted_at', a.submitted_at
      )
      ORDER BY a.started_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_history
  FROM (
    SELECT *
    FROM public.robocon_quiz_attempts
    WHERE mssv = v_mssv
    ORDER BY started_at DESC
    LIMIT 20
  ) a
  JOIN public.robocon_quiz_rounds r ON r.id = a.round_id;

  RETURN jsonb_build_object(
    'ok', true,
    'mssv', v_mssv,
    'active_question_count', v_active_questions,
    'rounds', v_rounds,
    'history', v_history,
    'server_now', now()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_get_quiz_dashboard(p_round_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_selected_round_id uuid := p_round_id;
  v_rounds jsonb := '[]'::jsonb;
  v_results jsonb := '[]'::jsonb;
  v_questions jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xem dashboard kiểm tra luật.');
  END IF;

  SELECT coalesce(
    jsonb_agg(
      (to_jsonb(r) || jsonb_build_object('attempt_count', r.attempt_count))
      ORDER BY r.opens_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rounds
  FROM (
    SELECT
      rd.*,
      (SELECT count(*)::int FROM public.robocon_quiz_attempts att WHERE att.round_id = rd.id) AS attempt_count
    FROM public.robocon_quiz_rounds rd
    ORDER BY rd.opens_at DESC
    LIMIT 30
  ) r;

  IF v_selected_round_id IS NULL THEN
    SELECT id INTO v_selected_round_id
    FROM public.robocon_quiz_rounds
    ORDER BY (is_open AND now() BETWEEN opens_at AND closes_at) DESC, opens_at DESC
    LIMIT 1;
  END IF;

  IF v_selected_round_id IS NOT NULL THEN
    SELECT coalesce(
      jsonb_agg(
        jsonb_build_object(
          'mssv', row_res.mssv,
          'name', row_res.name,
          'is_admin', row_res.is_admin,
          'attempt_id', row_res.attempt_id,
          'status', row_res.status,
          'score', row_res.score,
          'total_questions', row_res.total_questions,
          'percentage', row_res.percentage,
          'knockout_failed', row_res.knockout_failed,
          'knockout_wrong_count', row_res.knockout_wrong_count,
          'knockout_total_count', row_res.knockout_total_count,
          'started_at', row_res.started_at,
          'submitted_at', row_res.submitted_at
        )
        ORDER BY (row_res.attempt_id IS NOT NULL) DESC, coalesce(row_res.knockout_failed, false) ASC, row_res.score DESC NULLS LAST, row_res.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_results
    FROM (
      SELECT
        s.mssv,
        s.name,
        EXISTS (SELECT 1 FROM public.admin_mssv am WHERE am.mssv = s.mssv) AS is_admin,
        a.id AS attempt_id,
        coalesce(a.status, 'not_started') AS status,
        a.score,
        a.total_questions,
        CASE WHEN a.id IS NOT NULL AND a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1) ELSE NULL END AS percentage,
        coalesce(a.knockout_failed, false) AS knockout_failed,
        coalesce(a.knockout_wrong_count, 0) AS knockout_wrong_count,
        coalesce(a.knockout_total_count, 0) AS knockout_total_count,
        a.started_at,
        a.submitted_at
      FROM public.students s
      LEFT JOIN public.robocon_quiz_attempts a
        ON a.mssv = s.mssv AND a.round_id = v_selected_round_id
      WHERE s.is_active = true

      UNION ALL

      SELECT
        a.mssv,
        coalesce(
          (SELECT nullif(btrim(p.full_name), '') FROM public.profiles p WHERE p.mssv = a.mssv LIMIT 1),
          a.mssv
        ) AS name,
        true AS is_admin,
        a.id AS attempt_id,
        a.status,
        a.score,
        a.total_questions,
        CASE WHEN a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1) ELSE NULL END AS percentage,
        coalesce(a.knockout_failed, false) AS knockout_failed,
        coalesce(a.knockout_wrong_count, 0) AS knockout_wrong_count,
        coalesce(a.knockout_total_count, 0) AS knockout_total_count,
        a.started_at,
        a.submitted_at
      FROM public.robocon_quiz_attempts a
      WHERE a.round_id = v_selected_round_id
        AND NOT EXISTS (SELECT 1 FROM public.students s WHERE s.mssv = a.mssv AND s.is_active = true)
    ) row_res;
  END IF;

  SELECT coalesce(
    jsonb_agg(to_jsonb(q) ORDER BY q.code ASC),
    '[]'::jsonb
  )
  INTO v_questions
  FROM public.robocon_quiz_questions q;

  RETURN jsonb_build_object(
    'ok', true,
    'selected_round_id', v_selected_round_id,
    'rounds', v_rounds,
    'results', v_results,
    'questions', v_questions,
    'server_now', now()
  );
END;
$$;

DROP FUNCTION IF EXISTS public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean, text);

CREATE OR REPLACE FUNCTION public.admin_upsert_quiz_question(
  p_id uuid DEFAULT NULL,
  p_code text DEFAULT NULL,
  p_category text DEFAULT 'Chung',
  p_difficulty text DEFAULT 'medium',
  p_question_text text DEFAULT '',
  p_options jsonb DEFAULT '[]'::jsonb,
  p_correct_index int DEFAULT 0,
  p_explanation text DEFAULT '',
  p_rule_reference text DEFAULT '',
  p_is_active boolean DEFAULT true,
  p_image_url text DEFAULT NULL,
  p_is_knockout boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_code text := btrim(coalesce(p_code, ''));
  v_qtext text := btrim(coalesce(p_question_text, ''));
  v_diff text := CASE WHEN p_difficulty IN ('easy', 'medium', 'hard') THEN p_difficulty ELSE 'medium' END;
  v_img text := nullif(btrim(coalesce(p_image_url, '')), '');
  v_ko boolean := coalesce(p_is_knockout, false);
  v_row public.robocon_quiz_questions%rowtype;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền quản lý câu hỏi.');
  END IF;

  IF v_qtext = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Nội dung câu hỏi không được để trống.');
  END IF;

  IF jsonb_typeof(p_options) <> 'array' OR jsonb_array_length(p_options) <> 4 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Câu hỏi phải có đúng 4 đáp án A, B, C, D.');
  END IF;

  IF p_correct_index IS NULL OR p_correct_index < 0 OR p_correct_index > 3 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đáp án đúng phải nằm từ 0 đến 3.');
  END IF;

  IF v_code = '' THEN
    v_code := 'RB27-C' || to_char(now(), 'YYMMDDHH24MISS');
  END IF;

  IF p_id IS NOT NULL THEN
    UPDATE public.robocon_quiz_questions
    SET
      code = v_code,
      category = coalesce(nullif(btrim(p_category), ''), 'Chung'),
      difficulty = v_diff,
      question_text = v_qtext,
      options = p_options,
      correct_index = p_correct_index,
      explanation = coalesce(p_explanation, ''),
      rule_reference = coalesce(p_rule_reference, ''),
      is_active = coalesce(p_is_active, true),
      image_url = v_img,
      is_knockout = v_ko
    WHERE id = p_id
    RETURNING * INTO v_row;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy câu hỏi cần cập nhật.');
    END IF;
  ELSE
    INSERT INTO public.robocon_quiz_questions (
      code, category, difficulty, question_text, options, correct_index,
      explanation, rule_reference, is_active, image_url, is_knockout
    )
    VALUES (
      v_code,
      coalesce(nullif(btrim(p_category), ''), 'Chung'),
      v_diff,
      v_qtext,
      p_options,
      p_correct_index,
      coalesce(p_explanation, ''),
      coalesce(p_rule_reference, ''),
      coalesce(p_is_active, true),
      v_img,
      v_ko
    )
    ON CONFLICT (code) DO UPDATE SET
      category = excluded.category,
      difficulty = excluded.difficulty,
      question_text = excluded.question_text,
      options = excluded.options,
      correct_index = excluded.correct_index,
      explanation = excluded.explanation,
      rule_reference = excluded.rule_reference,
      is_active = excluded.is_active,
      image_url = excluded.image_url,
      is_knockout = excluded.is_knockout
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object('ok', true, 'question', to_jsonb(v_row));
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean, text, boolean) TO authenticated;

-- ==========================================================
-- 3. GẮN CỜ ĐỎ (CÂU ĐIỂM LIỆT) CHO NHÓM CÂU DỄ / NỀN TẢNG (Q01–Q60)
-- ==========================================================

UPDATE public.robocon_quiz_questions
SET is_knockout = true, updated_at = now()
WHERE difficulty = 'easy'
  AND code IN (
    'RB27-Q01', 'RB27-Q02', 'RB27-Q03', 'RB27-Q04', 'RB27-Q05', 'RB27-Q06', 'RB27-Q08',
    'RB27-Q11', 'RB27-Q12', 'RB27-Q17',
    'RB27-Q21', 'RB27-Q22', 'RB27-Q27',
    'RB27-Q41', 'RB27-Q42', 'RB27-Q48',
    'RB27-Q51', 'RB27-Q54', 'RB27-Q60'
  );

-- ==========================================================
-- 4. MỞ RỘNG THÊM 20 CÂU MỚI (RB27-Q61 → RB27-Q80) CHUẨN V1.1
-- ==========================================================

INSERT INTO public.robocon_quiz_questions (
  code, category, difficulty, is_knockout, question_text, options, correct_index,
  explanation, rule_reference, image_url, is_active
) VALUES
(
  'RB27-Q61',
  'Đội tuyển, Robot & An toàn',
  'easy',
  true,
  'Số lượng thành viên chính thức được ra sân thi đấu trong trận (3 phút) và tổng số sinh viên tối đa được vào sân trong 1 phút chuẩn bị (Setup) là bao nhiêu?',
  '["3 sinh viên chính thức trong trận; tối đa 6 sinh viên (3 chính thức + tối đa 3 Pit Crew) khi setup", "4 sinh viên chính thức trong trận; tối đa 6 sinh viên (4 chính thức + tối đa 2 Pit Crew) khi setup", "3 sinh viên chính thức trong trận; chỉ đúng 3 sinh viên đó được phép vào sân trong 1 phút setup", "2 sinh viên chính thức trong trận; tối đa 5 sinh viên (2 chính thức + tối đa 3 Pit Crew) khi setup"]'::jsonb,
  0,
  'Theo Điều 10.2, 10.3 và 4.1.6 (Rulebook V1.1), mỗi đội có đúng 3 thành viên sinh viên chính thức (cùng 1 giảng viên hướng dẫn) trực tiếp thi đấu trong trận. Trong 1 phút setup trước trận, tối đa 3 thành viên chính thức và tối đa 3 Pit Crew (tổng 6 sinh viên) được phép vào sân hỗ trợ chuẩn bị.',
  'Rulebook V1.1 · Điều 4.1.6, tr. 18 & Điều 10.2–10.3, tr. 28',
  NULL,
  true
),
(
  'RB27-Q62',
  'Đội tuyển, Robot & An toàn',
  'easy',
  true,
  'Khi trận đấu chính thức bắt đầu (sau 1 phút setup), các thành viên Pit Crew phải làm gì?',
  '["Ở lại sát ranh giới sân thi đấu để hỗ trợ bê robot mỗi khi có Retry", "Đứng cạnh đội trưởng ngoài vạch biên để giữ nút Freeze/Resume cho BR", "Rời khỏi khu vực sân và ở lại khu vực Pit Area suốt thời gian trận đấu", "Được phép vào sân bất kỳ lúc nào miễn không chạm trực tiếp vào các khối"]'::jsonb,
  2,
  'Theo Điều 10.3 (cập nhật V1.1), Pit Crew được hỗ trợ setup trên sân trước trận nhưng trong suốt thời gian trận đấu diễn ra bắt buộc phải ở lại khu vực Pit Area.',
  'Rulebook V1.1 · Điều 10.3, tr. 28',
  NULL,
  true
),
(
  'RB27-Q63',
  'Đội tuyển, Robot & An toàn',
  'medium',
  false,
  'Chức năng Freeze/Resume từ xa trên Builder Robot (BR) theo Điều 11.4 được phép sử dụng khi nào?',
  '["Đội được bấm tự do bất cứ lúc nào để chỉnh sửa lộ trình di chuyển cho BR", "Chỉ bấm khi trọng tài yêu cầu hoặc cho phép (như lúc có người vào Shared Area)", "Dùng để truyền tín hiệu phối hợp giữa robot TR và robot BR khi giao khối", "Dùng thay thế cho nút dừng khẩn cấp vật lý đi dây cứng (E-Stop) trên xe"]'::jsonb,
  1,
  'Điều 11.4 (mới ở V1.1) quy định BR bắt buộc có nút Freeze/Resume từ xa để tạm dừng toàn bộ cơ cấu khi trọng tài yêu cầu/cho phép (nhất là khi có người vào Shared Area). Dùng đúng mục đích này không bị coi là can thiệp tay hay giao tiếp trái phép, nhưng không được thay thế E-Stop vật lý.',
  'Rulebook V1.1 · Điều 11.4, tr. 29 & Điều 12.2, tr. 31',
  NULL,
  true
),
(
  'RB27-Q64',
  'Retry',
  'easy',
  true,
  'Khi đội muốn chủ động xin Retry trong trận đấu, ai là người thực hiện tín hiệu và theo cách nào?',
  '["Bất kỳ thành viên Pit Crew nào chạy vào sân nhấc ngay robot ra ngoài", "Người lái TR bấm giữ nút Freeze trên BR rồi tự động đưa robot về góc", "Giảng viên hướng dẫn đứng ngoài đường biên gọi trọng tài dừng đồng hồ trận", "Đội trưởng giơ tay hô \"Retry!\" và chỉ chạm robot sau khi trọng tài xác nhận"]'::jsonb,
  3,
  'Theo Điều 5.2.2 và 5.2.3, Đội trưởng phải giơ tay và hô "Retry!", và quá trình Retry chỉ bắt đầu sau khi trọng tài xác nhận yêu cầu.',
  'Rulebook V1.1 · Điều 5.2.2–5.2.3, tr. 21',
  NULL,
  true
),
(
  'RB27-Q65',
  'Đội tuyển, Robot & An toàn',
  'medium',
  false,
  'Phương thức khởi động Builder Robot (BR) hợp lệ theo Điều 11.19 là gì?',
  '["Kích hoạt qua công tắc Start trên robot hoặc bộ kích rời lúc bắt đầu hoặc Retry", "Điều khiển BR chạy bằng tay hết cầu thang lên sàn L1 rồi mới bật tự động", "Gửi lệnh chọn vị trí Building Spot từ máy tính đội xuống BR trong lúc thi đấu", "Bấm phím tắt trên bộ điều khiển tay cầm của TR để điều hướng BR khi lệch"]'::jsonb,
  0,
  'Theo Điều 11.19, BR chỉ được khởi động bởi thành viên vận hành công tắc Start (trên thân robot hoặc thiết bị kích hoạt rời thuộc danh mục loại trừ cân nặng) khi có còi bắt đầu hoặc sau khi Retry được xác nhận; sau đó cấm mọi can thiệp tay.',
  'Rulebook V1.1 · Điều 11.19, tr. 30 & Điều 11.11, tr. 29',
  NULL,
  true
),
(
  'RB27-Q66',
  'Sân & Cấu kiện',
  'easy',
  true,
  'Theo Appendix V1.1, Hàng rào chu vi Level 1 (L1 Perimeter Barrier) có kích thước tiết diện bao nhiêu và chỉ mở ở vị trí nào?',
  '["Dày 50 mm × cao 100 mm, mở tại 2 Transfer Area và 2 vùng L1 Shared Area", "Dày 30 mm × cao 50 mm, lắp hở toàn bộ cả 4 mặt của sàn Level 1", "Dày 30 mm × cao 50 mm bên trong viền 6000 mm, chỉ mở tại 2 Transfer Area", "Dày 50 mm × cao 50 mm bên ngoài viền 6000 mm, chỉ mở ở phía cầu thang L1"]'::jsonb,
  2,
  'Appendix V1.1 Sec. APP-3.6 quy định L1 Perimeter Barrier dày 30 mm, cao 50 mm, đặt bên trong khung 6000 × 6000 mm và CHỈ mở tại hai Khu vực Chuyển giao (Transfer Area).',
  'Appendix V1.1 · Sec. APP-3.6 (p. 9)',
  'images/robocon2027/fig6_appendix_level1.png',
  true
),
(
  'RB27-Q67',
  'Sân & Cấu kiện',
  'medium',
  false,
  'Do L1 Perimeter Barrier dày 30 mm đặt bên trong khung 6000 × 6000 mm, diện tích lòng sàn thực tế của Level 1 và kích thước của Level 2 lần lượt là bao nhiêu?',
  '["Lòng sàn L1 là 6000 mm × 6000 mm; sàn L2 là 3000 mm × 3000 mm", "Lòng sàn L1 là 5940 mm × 5940 mm; sàn L2 là 3000 mm × 3000 mm", "Lòng sàn L1 là 5900 mm × 5900 mm; sàn L2 là 2940 mm × 2940 mm", "Lòng sàn L1 là 5940 mm × 5940 mm; sàn L2 là 2500 mm × 2500 mm"]'::jsonb,
  1,
  'Theo Appendix V1.1 Sec. APP-3.6, trừ 30 mm barrier mỗi bên nên lòng sàn L1 là 5940 mm × 5940 mm (các Building Spot và L1 Retry Zone đặt sát mặt trong của barrier này). Level 2 đo 3000 mm × 3000 mm và không có barrier chu vi.',
  'Appendix V1.1 · Sec. APP-3.3, APP-3.4 & APP-3.6 (p. 6–9)',
  'images/robocon2027/fig6_appendix_level1.png',
  true
),
(
  'RB27-Q68',
  'Sân & Cấu kiện',
  'easy',
  true,
  'Kích thước mỗi Khu vực Chuyển giao (Transfer Area) là bao nhiêu và nằm ở cao độ nào?',
  '["1200 mm × 1200 mm, nằm ở mặt sàn Ground Area (cao độ 0 mm)", "700 mm × 700 mm, nằm ở cao độ mặt sàn Level 1 (600 mm)", "1000 mm × 1500 mm, nằm ở đoạn giữa của đường dốc (cao độ 300 mm)", "1000 mm × 1000 mm, nằm ở cao độ mặt sàn Level 1 (600 mm)"]'::jsonb,
  3,
  'Mỗi đội có 1 Transfer Area kích thước 1000 mm × 1000 mm tại mép Level 1 (cao 600 mm so với Ground Area), nối giữa đường dốc (Ramp) và cầu thang (Stairs).',
  'Appendix V1.1 · Sec. APP-3.3 & APP-3.5 (p. 6, 8)',
  'images/robocon2027/fig6_appendix_level1.png',
  true
),
(
  'RB27-Q69',
  'Sân & Cấu kiện',
  'medium',
  false,
  'Thông số đường dốc (Ramp) và mỗi bậc cầu thang (Stairs) nối Ground Area lên Level 1 theo Rulebook & Appendix V1.1 là gì?',
  '["Ramp dài 3500 mm; mỗi bậc cầu thang 300 mm (dài) × 1000 mm (rộng) × 150 mm (cao)", "Ramp dài 3000 mm; mỗi bậc cầu thang 250 mm (dài) × 1000 mm (rộng) × 150 mm (cao)", "Ramp dài 3500 mm; mỗi bậc cầu thang 300 mm (dài) × 800 mm (rộng) × 200 mm (cao)", "Ramp dài 4000 mm; mỗi bậc cầu thang 300 mm (dài) × 1000 mm (rộng) × 150 mm (cao)"]'::jsonb,
  0,
  'Đường dốc (Ramp) có chiều dài hình chiếu ngang 3500 mm lên độ cao 600 mm; cầu thang lên L1 có các bậc kích thước 300 mm (dài) × 1000 mm (rộng) × 150 mm (cao) (3 bậc bước + bậc thứ 4 lên mặt Transfer Area 600 mm).',
  'Appendix V1.1 · Sec. APP-3.5 (p. 8)',
  'images/robocon2027/fig8_appendix_sideviews.png',
  true
),
(
  'RB27-Q70',
  'Sân & Cấu kiện',
  'easy',
  true,
  'Trên toàn sân ABU Robocon 2027 có tổng cộng bao nhiêu ô đặt tháp (Building Spot) và phân bố ra sao?',
  '["8 ô tất cả: gồm 4 ô riêng trên sàn Level 1 và 4 ô chung trên sàn Level 2", "12 ô tất cả: gồm 8 ô nằm trên sàn Level 1 và 4 ô góc trên sàn Level 2", "10 ô tất cả: 6 ô trên Level 1 (4 riêng + 2 chung) và 4 ô chung trên Level 2", "10 ô tất cả: 4 ô riêng trên Level 1, 2 ô riêng trên Level 2 và 4 ô chung"]'::jsonb,
  2,
  'Toàn sân có 10 Building Spot (500 × 500 mm): 6 ô ở Level 1 (2 ô góc riêng cho Đỏ, 2 ô góc riêng cho Xanh, 2 ô nằm trên L1 Shared Area) và 4 ô ở 4 góc Level 2 (đều thuộc L2 Shared Area).',
  'Appendix V1.1 · Sec. APP-3.3 & APP-3.4 (p. 6–7)',
  'images/robocon2027/fig6_appendix_level1.png',
  true
),
(
  'RB27-Q71',
  'Sân & Cấu kiện',
  'medium',
  false,
  'Kích thước Khu vực Chung mặt đất (Ground Shared Area) đặt 12 Sky Block và khu vực chung quanh Trụ Mustika lần lượt là bao nhiêu?',
  '["1000 mm × 1000 mm (lưới 5×5 ô 200 mm) và 1200 mm × 1200 mm quanh Trụ Mustika", "1200 mm × 1200 mm (lưới 5×5 ô 200 mm) và 1000 mm × 1000 mm quanh Trụ Mustika", "1500 mm × 1500 mm cho khu Sky Block và 1000 mm × 1000 mm quanh Trụ Mustika", "1200 mm × 1200 mm (lưới 5×5 ô 200 mm) cho cả hai khu vực chung mặt đất"]'::jsonb,
  1,
  'Theo Mục 2 và Appendix Sec. APP-3.2, Ground Shared Area chứa 12 Sky Block rộng 1200 × 1200 mm (gồm lưới 5×5 ô 200 × 200 mm và lề 100 mm mỗi bên), còn khu vực chung quanh Trụ Mustika rộng 1000 × 1000 mm.',
  'Appendix V1.1 · Sec. APP-3.2 (p. 5)',
  'images/robocon2027/fig2_field_dimensions.png',
  true
),
(
  'RB27-Q72',
  'Quy trình trận đấu',
  'easy',
  true,
  'Khi Transporter Robot (TR) vẫn đang chạm vào mặt sàn Ground Area, TR có được phép vươn tay đặt khối lên Transfer Area không?',
  '["Được phép, miễn sao khối đặt nằm gọn trong ranh giới ô Transfer Area", "Chỉ được phép với Khối Đất nặng, còn Khối Trời thì không được phép", "Được phép bất cứ lúc nào nếu robot BR vẫn chưa leo lên tới Level 1", "Không được phép — khi chạm Ground Area, TR không được đặt khối lên TA"]'::jsonb,
  3,
  'Điều 3.4.5 quy định rõ: "While touching the Ground Area, TR cannot place objects on the Transfer Area." TR phải leo lên khỏi Ground Area (ví dụ lên đường dốc/Transfer Area) mới được đặt khối.',
  'Rulebook V1.1 · Điều 3.4.5, tr. 16',
  NULL,
  true
),
(
  'RB27-Q73',
  'Quy trình trận đấu',
  'medium',
  false,
  'Trong quá trình chuyển giao vật phẩm tại Transfer Area, quy định về tiếp xúc vật lý giữa TR và BR như thế nào?',
  '["Được phép chạm nhau, miễn phần tiếp xúc nằm trong ranh giới Transfer Area", "Cấm tuyệt đối hai robot TR và BR chạm vào nhau dưới mọi hình thức", "Chỉ được phép chạm nhau khi giao bóng Mustika, cấm khi giao các khối", "Được phép tiếp xúc trực tiếp với nhau ở mọi khu vực trên phần sân đội"]'::jsonb,
  0,
  'Theo Điều 4.4.3 (Transfer Protocol), tiếp xúc vật lý giữa TR và BR trong quá trình chuyển giao là hợp lệ nếu phần tiếp xúc nằm trong ranh giới Transfer Area.',
  'Rulebook V1.1 · Điều 4.4.3, tr. 20',
  NULL,
  true
),
(
  'RB27-Q74',
  'Quy trình trận đấu',
  'easy',
  true,
  'Mỗi đội được phép giữ tối đa bao nhiêu quả Mustika tại một thời điểm, và Trụ Mustika được nạp bổ sung đến khi nào?',
  '["Tối đa 2 quả/đội; Trụ Mustika chỉ có duy nhất 1 quả cho cả trận đấu", "Tối đa 1 quả/đội; làm rơi bóng là mất hẳn cơ hội, trụ không nạp lại", "Tối đa 1 quả/đội; trụ nạp liên tục tới khi có 1 quả an vị trên L2", "Không giới hạn số bóng Mustika nếu đội đã mở khóa Sanctuary Mandate"]'::jsonb,
  2,
  'Theo Điều 3.6.6–3.6.8 (V1.1), ban tổ chức chuẩn bị nhiều quả Mustika giống nhau và giữ Trụ Mustika luôn có 1 quả cho tới khi quả đầu tiên được an vị trên Central Pillar; mỗi đội chỉ được sở hữu tối đa 1 quả tại cùng thời điểm.',
  'Rulebook V1.1 · Điều 3.6.6–3.6.8, tr. 17',
  NULL,
  true
),
(
  'RB27-Q75',
  'Quy trình trận đấu',
  'medium',
  false,
  'Khi Đội Đỏ đã an vị thành công quả Mustika đầu tiên lên Trụ Trung tâm (Central Pillar), quả Mustika mà Đội Xanh đang cầm trên tay được xử lý thế nào?',
  '["Đội Xanh vẫn được phép đẩy quả của Đội Đỏ ra để đặt quả của mình lên", "Quả thứ hai lập tức vô hiệu và bị thu hồi — chỉ quả đầu tiên hợp lệ", "Đội Xanh vẫn nhận thêm một nửa số điểm (125 điểm) nếu đặt cạnh trụ", "Trọng tài thổi còi kết thúc sớm toàn bộ trận đấu ngay tại thời điểm đó"]'::jsonb,
  1,
  'Điều 3.6.8 và 8.5.2 quy định chỉ quả Mustika đầu tiên an vị là hợp lệ; từ thời điểm đó mọi quả Mustika khác trở thành không hợp lệ và sẽ được thu hồi khi an toàn (trận đấu vẫn tiếp tục chạy đủ 3 phút).',
  'Rulebook V1.1 · Điều 3.6.8, tr. 17 & Điều 4.2.3, tr. 18 & Điều 8.5.2, tr. 26',
  NULL,
  true
),
(
  'RB27-Q76',
  'Vi phạm & Truất quyền',
  'easy',
  true,
  'Theo Điều 6.3 (Rulebook V1.1), chuyện gì xảy ra nếu robot làm rơi Khối Trời (Sky Block) hoặc để Khối Trời chạm sàn ngoài vùng hợp lệ (kể cả khi đang giữ trên tay)?',
  '["Chỉ bị trọng tài nhắc nhở, robot nhặt lại khối đi tiếp không bị phạt", "Chỉ loại bỏ Khối Trời đó theo dạng Failure, robot không bị Forced Retry", "Đội bị truất quyền thi đấu ngay lập tức và nhận tổng 0 điểm toàn trận", "Khối Trời đó bị loại khỏi sân và robot phạm lỗi nhận ngay Forced Retry"]'::jsonb,
  3,
  'Khác với Khối Đất (Failure không gây Forced Retry theo Điều 5.1.4), Khối Trời bị rơi, chạm sàn ngoài Ground Shared Area / Transfer Area / Building Spot (kể cả khi đang cầm), hoặc đặt sai thứ tự sẽ bị loại khỏi sân VÀ robot bị Forced Retry (Điều 6.3). Điểm Transfer đã ghi trước đó vẫn giữ nguyên.',
  'Rulebook V1.1 · Điều 6.3, tr. 23',
  NULL,
  true
),
(
  'RB27-Q77',
  'Vi phạm & Truất quyền',
  'hard',
  false,
  'Nếu một robot vô tình đẩy/va làm 3 Khối Trời (Sky Block) cùng lúc trượt ra khỏi Ground Shared Area trong cùng một sự cố, trọng tài xử lý số khối đó như thế nào?',
  '["Loại 1 khối + Forced Retry; 2 khối kia đặt trả vào ô trống Ground Shared Area", "Cả 3 khối đều bị loại bỏ vĩnh viễn khỏi sân và robot nhận Forced Retry", "Không khối nào bị loại; trọng tài đặt lại cả 3 khối và chỉ nhắc nhở đội", "Đội phạm lỗi bị xử thua 0 điểm ngay lập tức vì làm hỏng 3 khối dùng chung"]'::jsonb,
  0,
  'Điều 6.3 quy định rõ ngoại lệ nhân văn cho va chạm tập thể: nếu nhiều Sky Block rời khỏi Ground Shared Area trong cùng 1 sự cố, chỉ 1 khối bị loại, các khối khác được đặt trả về vị trí trống trong Ground Shared Area khi an toàn (robot vẫn nhận Forced Retry).',
  'Rulebook V1.1 · Điều 6.3, tr. 23',
  NULL,
  true
),
(
  'RB27-Q78',
  'Vi phạm & Truất quyền',
  'medium',
  false,
  'Nếu TR cầm cùng lúc 4 khối (vượt giới hạn 3 khối), hình phạt và cách xử lý khối theo Điều 6.4 là gì?',
  '["TR bị Forced Retry; toàn bộ 4 khối đang cầm bị loại bỏ hết khỏi sân", "Chỉ bị cảnh cáo miệng, robot thả bớt 1 khối xuống sàn rồi tiếp tục chạy", "TR bị Forced Retry; khối lấy sau cùng (thứ 4) bị loại, giữ 3 khối hợp lệ", "TR bị Forced Retry nhưng vẫn được giữ nguyên đủ 4 khối khi khởi động lại"]'::jsonb,
  2,
  'Điều 6.4 quy định: vượt giới hạn mang khối (TR > 3, BR > 2) hoặc cầm khối kèm Mustika sẽ bị Forced Retry; khối lấy sau cùng vượt mức (hoặc khối cầm kèm Mustika) bị loại, robot khởi động lại với số khối hợp lệ.',
  'Rulebook V1.1 · Điều 6.4, tr. 23',
  NULL,
  true
),
(
  'RB27-Q79',
  'Vi phạm & Truất quyền',
  'medium',
  false,
  'Nếu một đội cố tình làm hỏng hoặc cố ý vô hiệu hóa các Khối Trời (Sky Block) dùng chung để triệt tiêu nguồn điểm của đối phương, hành vi này bị xử lý ra sao?',
  '["Chỉ bị Forced Retry một lần tương tự như các lỗi vô tình làm rơi khối", "Bị tính là Hành vi phi thể thao (Điều 7.3) và có thể bị Truất quyền 0 điểm", "Được chấp nhận nếu áp dụng làm chiến thuật phòng thủ giữ tỉ số cuối trận", "Chỉ bị trọng tài trừ 40 điểm trực tiếp cho mỗi Khối Trời bị vô hiệu hóa"]'::jsonb,
  1,
  'Cả Điều 6.3 và Điều 7.3 đều nhấn mạnh: cố ý làm mất hiệu lực Khối Trời (intentional invalidation of Sky Blocks) là hành vi phi thể thao (Unsportsmanlike Conduct) và có thể dẫn tới Truất quyền (0 điểm).',
  'Rulebook V1.1 · Điều 6.3, tr. 23 & Điều 7.3, tr. 24',
  NULL,
  true
),
(
  'RB27-Q80',
  'Đội tuyển, Robot & An toàn',
  'medium',
  false,
  'Quy định về Hộp vận chuyển robot (Transportation Box) và bậc đào tạo của sinh viên tham gia (thành viên chính thức & Pit Crew) theo Rulebook V1.1 là gì?',
  '["Tối đa 2 hộp 1200 × 800 × 800 mm (≤ 100 kg/hộp); mở cho cả học viên cao học", "Tối đa 1 hộp 1400 × 1000 × 1200 mm (≤ 150 kg); chỉ dành cho sinh viên đại học", "Không giới hạn kích thước hay số hộp, miễn tổng cân nặng 2 robot ≤ 60 kg", "Tối đa 1 hộp 1500 × 800 × 900 mm (≤ 180 kg); chỉ sinh viên ĐH/CĐ, cấm sau ĐH"]'::jsonb,
  3,
  'Theo Điều 10.4, thành viên đội và Pit Crew chỉ giới hạn ở sinh viên bậc đại học hoặc cao đẳng (cấm học viên sau đại học). Theo Điều 11.17, mỗi đội chuẩn bị tối đa 1 hộp vận chuyển 1500 × 800 × 900 mm (D × R × C) với tổng trọng lượng cả hộp ≤ 180 kg.',
  'Rulebook V1.1 · Điều 10.4, tr. 28 & Điều 11.17, tr. 30',
  NULL,
  true
)
ON CONFLICT (code) DO UPDATE SET
  category = excluded.category,
  difficulty = excluded.difficulty,
  is_knockout = excluded.is_knockout,
  question_text = excluded.question_text,
  options = excluded.options,
  correct_index = excluded.correct_index,
  explanation = excluded.explanation,
  rule_reference = excluded.rule_reference,
  image_url = excluded.image_url,
  is_active = excluded.is_active,
  updated_at = now();

COMMIT;
