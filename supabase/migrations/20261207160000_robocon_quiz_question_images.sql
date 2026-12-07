-- Migration: 20261207160000_robocon_quiz_question_images.sql
-- Description: Hỗ trợ hình ảnh sơ đồ sân (image_url) cho câu hỏi kiểm tra Luật Robocon 2027,
--              truyền qua RPC client & review nhưng giữ nguyên bảo mật không lộ đáp án.

-- 1. Thêm cột image_url vào bảng câu hỏi
ALTER TABLE public.robocon_quiz_questions
  ADD COLUMN IF NOT EXISTS image_url text DEFAULT NULL;

-- 2. Cập nhật _robocon_quiz_build_client_questions: trả thêm image_url (không trả đáp án/giải thích)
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

-- 3. Cập nhật _robocon_quiz_finalize_and_review: trả thêm image_url trong review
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
  v_score int := 0;
  v_total int := 0;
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

    v_review := v_review || jsonb_build_array(
      jsonb_build_object(
        'question_id', v_qid::text,
        'code', coalesce(v_item->>'code', ''),
        'category', coalesce(v_item->>'category', ''),
        'difficulty', coalesce(v_item->>'difficulty', 'medium'),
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

  IF v_attempt.status = 'in_progress' THEN
    UPDATE public.robocon_quiz_attempts
    SET
      answers = v_answers,
      score = v_score,
      total_questions = v_total,
      status = CASE WHEN p_target_status IN ('submitted', 'expired') THEN p_target_status ELSE 'submitted' END,
      submitted_at = coalesce(submitted_at, now())
    WHERE id = p_attempt_id
    RETURNING * INTO v_attempt;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'attempt_id', v_attempt.id,
    'round_id', v_attempt.round_id,
    'mssv', v_attempt.mssv,
    'status', v_attempt.status,
    'score', v_attempt.score,
    'total_questions', v_attempt.total_questions,
    'percentage', CASE WHEN v_attempt.total_questions > 0 THEN round((v_attempt.score::numeric * 100.0) / v_attempt.total_questions, 1) ELSE 0 END,
    'started_at', v_attempt.started_at,
    'submitted_at', v_attempt.submitted_at,
    'review', v_review
  );
END;
$$;

-- 4. Cập nhật start_robocon_quiz_attempt: giữ nguyên category_filter + lưu image_url vào snapshot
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
    SELECT id, code, category, difficulty, question_text, image_url, options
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

-- 5. Cập nhật admin_upsert_quiz_question (thêm p_image_url) & admin_import_quiz_questions
DROP FUNCTION IF EXISTS public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean);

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
  p_image_url text DEFAULT NULL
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
  v_row public.robocon_quiz_questions%rowtype;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền quản lý câu hỏi.');
  END IF;

  IF v_qtext = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Nội dung câu hỏi không được để trống.');
  END IF;

  IF jsonb_typeof(p_options) <> 'array' OR jsonb_array_length(p_options) <> 4 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Phải có chính xác 4 đáp án.');
  END IF;

  IF p_correct_index IS NULL OR p_correct_index < 0 OR p_correct_index > 3 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ số đáp án đúng phải từ 0 đến 3.');
  END IF;

  IF v_code = '' THEN
    v_code := 'RB27-CUSTOM-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS');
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
      image_url = v_img,
      is_active = coalesce(p_is_active, true)
    WHERE id = p_id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.robocon_quiz_questions (
      code, category, difficulty, question_text, options, correct_index, explanation, rule_reference, image_url, is_active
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
      v_img,
      coalesce(p_is_active, true)
    )
    ON CONFLICT (code) DO UPDATE SET
      category = excluded.category,
      difficulty = excluded.difficulty,
      question_text = excluded.question_text,
      options = excluded.options,
      correct_index = excluded.correct_index,
      explanation = excluded.explanation,
      rule_reference = excluded.rule_reference,
      image_url = excluded.image_url,
      is_active = excluded.is_active
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object('ok', true, 'question', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_import_quiz_questions(p_questions jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_item jsonb;
  v_imported int := 0;
  v_code text;
  v_qtext text;
  v_opts jsonb;
  v_cidx int;
  v_diff text;
  v_img text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền import câu hỏi.');
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) <> 'array' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Dữ liệu import phải là mảng JSON câu hỏi.');
  END IF;

  FOR v_item IN SELECT elem FROM jsonb_array_elements(p_questions) AS t(elem)
  LOOP
    v_qtext := btrim(coalesce(v_item->>'question_text', ''));
    v_opts := v_item->'options';
    v_cidx := coalesce((v_item->>'correct_index')::int, -1);
    v_diff := CASE WHEN (v_item->>'difficulty') IN ('easy', 'medium', 'hard') THEN v_item->>'difficulty' ELSE 'medium' END;
    v_img := nullif(btrim(coalesce(v_item->>'image_url', '')), '');

    IF v_qtext = '' OR jsonb_typeof(v_opts) <> 'array' OR jsonb_array_length(v_opts) <> 4 OR v_cidx < 0 OR v_cidx > 3 THEN
      CONTINUE;
    END IF;

    v_code := btrim(coalesce(v_item->>'code', ''));
    IF v_code = '' THEN
      v_code := 'RB27-IMP-' || substr(md5(v_qtext), 1, 10);
    END IF;

    INSERT INTO public.robocon_quiz_questions (
      code, category, difficulty, question_text, options, correct_index, explanation, rule_reference, image_url, is_active
    )
    VALUES (
      v_code,
      coalesce(nullif(btrim(v_item->>'category'), ''), 'Chung'),
      v_diff,
      v_qtext,
      v_opts,
      v_cidx,
      coalesce(v_item->>'explanation', ''),
      coalesce(v_item->>'rule_reference', ''),
      v_img,
      coalesce((v_item->>'is_active')::boolean, true)
    )
    ON CONFLICT (code) DO UPDATE SET
      category = excluded.category,
      difficulty = excluded.difficulty,
      question_text = excluded.question_text,
      options = excluded.options,
      correct_index = excluded.correct_index,
      explanation = excluded.explanation,
      rule_reference = excluded.rule_reference,
      image_url = excluded.image_url,
      is_active = excluded.is_active;

    v_imported := v_imported + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'imported_count', v_imported);
END;
$$;

REVOKE ALL ON FUNCTION public._robocon_quiz_build_client_questions(jsonb) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public._robocon_quiz_finalize_and_review(uuid, jsonb, text) FROM public, anon, authenticated;

REVOKE ALL ON FUNCTION public.start_robocon_quiz_attempt(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_robocon_quiz_attempt(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_import_quiz_questions(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_import_quiz_questions(jsonb) TO authenticated, service_role;
