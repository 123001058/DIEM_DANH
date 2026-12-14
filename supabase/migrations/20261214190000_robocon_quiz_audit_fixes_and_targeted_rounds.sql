-- Migration: 20261214190000_robocon_quiz_audit_fixes_and_targeted_rounds.sql
-- Description:
--   1. Hỗ trợ mở đợt kiểm tra cho CÁ NHÂN / NHÓM THÀNH VIÊN CHỈ ĐỊNH (target_mssvs text[])
--      thay vì chỉ mở chung toàn đội.
--   2. Khắc phục toàn bộ lỗi phát hiện khi rà soát /dev-team bộ 80 câu:
--      - Đồng bộ RB27-Q53 trên DB live ("tự động" thay vì "bán tự động").
--      - Sửa trích dẫn sai trên RB27-Q22 (bỏ Sec. 6.6.1 không liên quan).
--      - Chuyển cờ điểm liệt từ câu hành chính RB27-Q51 sang câu lỗi khu vực thực chiến RB27-Q31.
--      - Sửa danh mục RB27-Q50 và bỏ phương án nhiễu/ngoặc/mã chuẩn lộ đáp án trên Q05, Q19, Q31, Q35, Q50, Q56, Q59.
--      - Thay 5 câu trùng lặp (Q63, Q64, Q77, Q78, Q79) bằng 5 câu luật V1.1 hoàn toàn mới (Sec. 4.1.2, 4.4.1, 11.12/11.16.1, 11.18, 13.1/13.3).
--      - Chuẩn hóa định dạng trích dẫn Sec. X (p. Y) thống nhất cho Q61-Q80.

BEGIN;

-- ==========================================================
-- 1. HỖ TRỢ MỞ ĐỢT KIỂM TRA CHO CÁ NHÂN / THÀNH VIÊN CHỈ ĐỊNH
-- ==========================================================

ALTER TABLE public.robocon_quiz_rounds
  ADD COLUMN IF NOT EXISTS target_mssvs text[] DEFAULT NULL;

DROP FUNCTION IF EXISTS public.admin_open_quiz_round(text, int, int, int, text);

CREATE OR REPLACE FUNCTION public.admin_open_quiz_round(
  p_title text,
  p_question_count int DEFAULT 10,
  p_duration_minutes int DEFAULT 10,
  p_hours_open int DEFAULT 48,
  p_category_filter text DEFAULT NULL,
  p_target_mssvs text[] DEFAULT NULL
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
  v_qcount int := GREATEST(1, LEAST(50, coalesce(p_question_count, 10)));
  v_dur int := GREATEST(1, LEAST(120, coalesce(p_duration_minutes, 10)));
  v_hours int := GREATEST(1, LEAST(720, coalesce(p_hours_open, 48)));
  v_cat_filter text := nullif(btrim(coalesce(p_category_filter, '')), '');
  v_cat_count int := 0;
  v_targets text[] := NULL;
  v_target_count int := 0;
  v_single_name text := NULL;
  v_round public.robocon_quiz_rounds%rowtype;
  v_key text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền mở đợt kiểm tra.');
  END IF;

  IF lower(coalesce(v_cat_filter, '')) = 'all' THEN
    v_cat_filter := NULL;
  END IF;

  IF v_cat_filter IS NOT NULL THEN
    SELECT count(*)::int INTO v_cat_count
    FROM public.robocon_quiz_questions
    WHERE is_active = true AND category = v_cat_filter;

    IF v_cat_count = 0 THEN
      RETURN jsonb_build_object('ok', false, 'message', format('Chủ đề "%s" hiện chưa có câu hỏi nào đang bật.', v_cat_filter));
    END IF;
  END IF;

  IF p_target_mssvs IS NOT NULL THEN
    SELECT coalesce(array_agg(DISTINCT t ORDER BY t), NULL)
    INTO v_targets
    FROM (
      SELECT nullif(btrim(elem), '') AS t
      FROM unnest(p_target_mssvs) AS elem
    ) s
    WHERE t IS NOT NULL;
  END IF;

  v_target_count := coalesce(array_length(v_targets, 1), 0);
  IF v_target_count = 0 THEN
    v_targets := NULL;
  END IF;

  IF v_title = '' THEN
    v_title := 'Kiểm tra Luật Robocon 2027 (' ||
               to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') || ')';
    IF v_cat_filter IS NOT NULL THEN
      v_title := v_title || ' — ' || v_cat_filter;
    END IF;
    IF v_targets IS NOT NULL THEN
      IF v_target_count = 1 THEN
        SELECT s.name INTO v_single_name
        FROM public.students s
        WHERE s.mssv = v_targets[1]
        LIMIT 1;
        v_title := v_title || ' · Cá nhân (' || coalesce(nullif(btrim(v_single_name), ''), v_targets[1]) || ')';
      ELSE
        v_title := v_title || ' · ' || v_target_count || ' thành viên';
      END IF;
    END IF;
  END IF;

  SELECT coalesce(nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
    INTO v_admin_name
  FROM public.profiles p WHERE p.user_id = v_uid;

  v_key := 'MANUAL-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(gen_random_uuid()::text, 1, 6);

  INSERT INTO public.robocon_quiz_rounds (
    round_key, title, mode, category_filter, target_mssvs, question_count, duration_minutes, opens_at, closes_at, is_open, created_by
  )
  VALUES (
    v_key,
    v_title,
    'manual',
    v_cat_filter,
    v_targets,
    v_qcount,
    v_dur,
    now(),
    now() + make_interval(hours => v_hours),
    true,
    v_admin_name
  )
  RETURNING * INTO v_round;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_round));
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
        'target_mssvs', r.target_mssvs,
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
    AND now() BETWEEN r.opens_at AND r.closes_at
    AND (
      r.target_mssvs IS NULL
      OR array_length(r.target_mssvs, 1) IS NULL
      OR v_mssv = ANY(r.target_mssvs)
    );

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

  IF v_round.target_mssvs IS NOT NULL
     AND array_length(v_round.target_mssvs, 1) IS NOT NULL
     AND NOT (v_mssv = ANY(v_round.target_mssvs)) THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Đợt kiểm tra này chỉ mở cho thành viên được chỉ định.');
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

CREATE OR REPLACE FUNCTION public.admin_get_quiz_dashboard(p_round_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_selected_round_id uuid := p_round_id;
  v_selected_targets text[] := NULL;
  v_rounds jsonb := '[]'::jsonb;
  v_results jsonb := '[]'::jsonb;
  v_questions jsonb := '[]'::jsonb;
  v_students jsonb := '[]'::jsonb;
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
    SELECT target_mssvs INTO v_selected_targets
    FROM public.robocon_quiz_rounds
    WHERE id = v_selected_round_id;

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
        AND (
          v_selected_targets IS NULL
          OR array_length(v_selected_targets, 1) IS NULL
          OR s.mssv = ANY(v_selected_targets)
        )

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

  SELECT coalesce(
    jsonb_agg(jsonb_build_object('mssv', s.mssv, 'name', s.name) ORDER BY s.name ASC),
    '[]'::jsonb
  )
  INTO v_students
  FROM public.students s
  WHERE s.is_active = true;

  RETURN jsonb_build_object(
    'ok', true,
    'selected_round_id', v_selected_round_id,
    'rounds', v_rounds,
    'results', v_results,
    'questions', v_questions,
    'students', v_students,
    'server_now', now()
  );
END;
$$;

-- ==========================================================
-- 2. SỬA LỖI NỘI DUNG, TRÍCH DẪN & CỜ LIỆT TRÊN 60 CÂU CŨ
-- ==========================================================

-- RB27-Q05: Cân cặp thuộc tính 2x2 để loại bỏ mẹo chọn số đông
UPDATE public.robocon_quiz_questions
SET
  options = '[
    "12 khối riêng mỗi đội, kích thước 200 × 200 × 200 mm, sơn một màu đồng nhất theo đội",
    "12 khối dùng chung, kích thước 200 × 200 × 200 mm, một nửa màu đỏ và nửa đối diện màu xanh",
    "20 khối dùng chung, kích thước 250 × 250 × 250 mm, một nửa màu đỏ và nửa đối diện màu xanh",
    "20 khối riêng mỗi đội, kích thước 250 × 250 × 250 mm, sơn hai mặt đỏ và xanh đối diện"
  ]'::jsonb
WHERE code = 'RB27-Q05';

-- RB27-Q19: Bỏ ngoặc tiếng Anh (physically present) lộ đáp án
UPDATE public.robocon_quiz_questions
SET
  options = '[
    "BR có thể đứng hoàn toàn trên L1 và vươn tay máy lên L2 để đặt",
    "BR bắt buộc phải hiện diện trực tiếp bằng toàn bộ thân xe trên Tầng 2 (L2)",
    "BR chỉ cần có hình chiếu đứng chạm vào mép ngoài của L2",
    "TR và BR phải cùng đứng trên L1 để phối hợp nâng khối lên L2"
  ]'::jsonb
WHERE code = 'RB27-Q19';

-- RB27-Q22: Sửa rule_reference (bỏ Sec. 6.6.1 Tower Protection không liên quan)
UPDATE public.robocon_quiz_questions
SET
  rule_reference = 'Rulebook V1.1 · Sec. 5.1.2 Forced Retry & Sec. 5.3.1 (p. 17)'
WHERE code = 'RB27-Q22';

-- RB27-Q31: Bỏ ngoặc (dẫn đến Forced Retry) lộ đáp án và bật cờ điểm liệt (thay Q51)
UPDATE public.robocon_quiz_questions
SET
  is_knockout = true,
  options = '[
    "Xét theo hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot vượt vào khu vực cấm",
    "Chỉ tính lỗi khi toàn bộ khung gầm và bánh xe của robot chạm hẳn xuống mặt sàn khu vực cấm",
    "Chỉ tính lỗi khi robot chạm vào vật phẩm đối phương; vươn tay máy qua không khí vẫn hợp lệ",
    "Chỉ nhắc nhở ở lần đầu tiên và chỉ tuyên bố Forced Retry từ lần vi phạm thứ hai trở đi"
  ]'::jsonb
WHERE code = 'RB27-Q31';

-- RB27-Q35: Cả 4 phương án đều nhắc Mustika + khối để không lộ đáp án A; giữ 5.1.3 & 6.2 trong explanation
UPDATE public.robocon_quiz_questions
SET
  question_text = 'Nếu một robot đang cầm Mustika lại cầm thêm một Khối (hoặc TR đang mang 3 khối lại lấy thêm khối thứ 4), trọng tài xử lý thế nào?',
  options = '[
    "Forced Retry; khối vượt mức hoặc mang kèm Mustika bị loại, riêng Mustika bị thu hồi thay quả mới",
    "Toàn bộ các khối và quả Mustika đang cầm đều bị loại, robot khởi động lại từ đầu tay không",
    "Robot bị Forced Retry nhưng được giữ toàn bộ số khối và Mustika đang cầm để thi đấu tiếp",
    "Chỉ bị cảnh cáo và trừ 20 điểm, robot tự thả bớt khối hoặc Mustika ra sàn để chạy tiếp"
  ]'::jsonb
WHERE code = 'RB27-Q35';

-- RB27-Q50: Chuyển đúng nhóm Đội tuyển, Robot & An toàn và thay phương án nhiễu hợp lý hơn
UPDATE public.robocon_quiz_questions
SET
  category = 'Đội tuyển, Robot & An toàn',
  options = '[
    "Ưu tiên áp dụng Phụ lục (Appendix V1.1) vì đây là bản vẽ kỹ thuật chi tiết hơn",
    "Ưu tiên áp dụng tài liệu có ngày phát hành gần hơn do Ban Tổ chức công bố",
    "Ưu tiên áp dụng tài liệu Luật thi đấu chính (Rulebook V1.1)",
    "Phụ lục ưu tiên cho kích thước vật phẩm, còn Rulebook chỉ ưu tiên cho cách tính điểm"
  ]'::jsonb
WHERE code = 'RB27-Q50';

-- RB27-Q51: Tắt cờ điểm liệt cho câu hỏi hành chính số đội mỗi quốc gia
UPDATE public.robocon_quiz_questions
SET is_knockout = false
WHERE code = 'RB27-Q51';

-- RB27-Q53: Đồng bộ live DB từ "bán tự động" -> "tự động" khớp JSON & Rule 11.2
UPDATE public.robocon_quiz_questions
SET
  options = '[
    "TR bắt buộc lái tay; BR tự động hoàn toàn và bị cấm trang bị chức năng dừng từ xa",
    "Cả TR và BR đều bắt buộc phải vận hành tự động hoàn toàn không có người lái",
    "BR được phép chuyển sang lái tay khi gặp sự cố và bấm Freeze tự do khi cần",
    "TR có thể lái tay hoặc tự động; BR bắt buộc tự động hoàn toàn và có Freeze/Resume từ xa"
  ]'::jsonb
WHERE code = 'RB27-Q53';

-- RB27-Q56: Bỏ mã IEEE lộ đáp án khỏi options (giữ trong explanation)
UPDATE public.robocon_quiz_questions
SET
  options = '[
    "Wi-Fi, LoRa và Bluetooth; Ban Tổ chức cấp kênh tần số riêng cho từng đội",
    "Wi-Fi, Zigbee và Bluetooth; Ban Tổ chức không đảm bảo chất lượng sóng sân",
    "Sóng RF 2.4 GHz tùy chỉnh và Zigbee; nghiêm cấm Wi-Fi và Bluetooth",
    "Wi-Fi, Zigbee và mạng di động 4G/5G; dùng chung băng tần do đội tự chọn"
  ]'::jsonb
WHERE code = 'RB27-Q56';

-- RB27-Q59: Bỏ mã chuẩn IEC 60825-1 lộ đáp án khỏi options (giữ trong explanation)
UPDATE public.robocon_quiz_questions
SET
  options = '[
    "Áp suất khí nén ≤ 600 kPa; nghiêm cấm sử dụng mọi loại laser trên robot",
    "Áp suất khí nén ≤ 800 kPa; cho phép dùng laser Class 3R nếu có kính bảo hộ",
    "Áp suất khí nén ≤ 600 kPa; chỉ dùng laser Class 1 hoặc Class 2 đạt chuẩn an toàn",
    "Áp suất khí nén ≤ 500 kPa; tự do dùng mọi loại laser dưới 5 mW không phân loại"
  ]'::jsonb
WHERE code = 'RB27-Q59';

-- ==========================================================
-- 3. THAY 5 CÂU TRÙNG LẶP (Q63, Q64, Q77, Q78, Q79) & CHUẨN HÓA TRÍCH DẪN Q61–Q80
-- ==========================================================

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 4.1.6 (p. 14) & Sec. 10.2–10.3 (p. 25)'
WHERE code = 'RB27-Q61';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 10.3 (p. 25)'
WHERE code = 'RB27-Q62';

-- RB27-Q63: Thay câu trùng Freeze/Resume bằng quy tắc vị trí Start Zone khi kết thúc Setup (Sec. 4.1.2)
UPDATE public.robocon_quiz_questions
SET
  category = 'Quy trình trận đấu',
  difficulty = 'easy',
  is_knockout = true,
  question_text = 'Khi hết 1 phút chuẩn bị (Setup), quy định về vị trí đặt hai robot TR và BR trong hai ô Start/Retry Zone là gì?',
  options = '[
    "TR bắt buộc ở ô gần Transfer Area, BR ở ô còn lại, được thò tay gắp ra ngoài",
    "Mỗi robot đặt trong một ô Start/Retry Zone tự chọn, không bộ phận nào vượt ranh giới",
    "Đội có thể đặt cả hai robot chồng vào cùng một ô Start/Retry Zone nếu đủ chỗ",
    "Chỉ cần bánh xe nằm trong ô Start/Retry Zone, kết cấu trên cao được phép nhô ra"
  ]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Sec. 4.1.2 (p. 14), trước khi kết thúc 1 phút chuẩn bị, TR và BR phải nằm hoàn toàn bên trong 2 ô Start/Retry Zone (đội tự chọn ô cho từng robot); không bộ phận nào được vượt ranh giới theo hình chiếu đứng.',
  rule_reference = 'Rulebook V1.1 · Sec. 4.1.2 (p. 14)'
WHERE code = 'RB27-Q63';

-- RB27-Q64: Thay câu trùng xin Retry bằng quy tắc nhấc mang khối, cấm đẩy kéo trên sàn (Sec. 4.4.1)
UPDATE public.robocon_quiz_questions
SET
  category = 'Quy trình trận đấu',
  difficulty = 'easy',
  is_knockout = true,
  question_text = 'Khi di chuyển các Khối Đất hoặc Khối Trời tới Transfer Area hay Building Spot, robot phải thao tác như thế nào theo Mục 4.4.1?',
  options = '[
    "Được phép đẩy hoặc trượt khối dọc mặt sàn miễn không làm nghiêng đổ tháp khác",
    "TR được phép đẩy khối dưới Ground Area, nhưng BR trên L1 bắt buộc phải nhấc hẳn khối",
    "Robot phải nhấc và mang khối lên, nghiêm cấm đẩy, kéo lê hoặc trượt khối trên sàn",
    "Chỉ các Khối Trời mới phải nhấc lên, còn Khối Đất được đẩy trên sàn cho nhanh"
  ]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Sec. 4.4.1 (p. 16), robot bắt buộc phải nhấc và mang các khối để di chuyển; mọi hành vi đẩy, kéo lê hoặc làm trượt khối dọc mặt sàn tới Transfer Area hoặc Building Spot đều bị cấm.',
  rule_reference = 'Rulebook V1.1 · Sec. 4.4.1 (p. 16)'
WHERE code = 'RB27-Q64';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 11.19 (p. 27) & Sec. 11.11 (p. 26)'
WHERE code = 'RB27-Q65';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 3.4.5 (p. 12)'
WHERE code = 'RB27-Q72';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 4.4.3 (p. 16)'
WHERE code = 'RB27-Q73';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 3.6.6 & Sec. 3.6.8 (p. 13)'
WHERE code = 'RB27-Q74';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 3.6.8 (p. 13), Sec. 4.2.3 (p. 15) & Sec. 8.5.2 (p. 23)'
WHERE code = 'RB27-Q75';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 6.3 (p. 19)'
WHERE code = 'RB27-Q76';

-- RB27-Q77: Thay câu trùng 3 Sky Blocks bằng quy tắc nguồn năng lượng & loại pin bị CẤM (Sec. 11.12 & 11.16.1)
UPDATE public.robocon_quiz_questions
SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'easy',
  is_knockout = true,
  question_text = 'Theo Mục 11.12 và 11.16.1, nguồn năng lượng nào được phép dùng và loại pin nào bị NGHIÊM CẤM trên robot?',
  options = '[
    "Chỉ dùng pin, khí nén, lực đàn hồi; cấm ắc-quy chì-axit và pin dán keo cố định",
    "Được dùng pin hoặc động cơ đốt trong cỡ nhỏ; cấm dùng bình khí nén trên robot",
    "Cho phép dùng ắc-quy chì-axit miễn bọc cách điện kín và đặt thấp dưới khung gầm",
    "Chỉ cho phép pin LiPo, nghiêm cấm mọi cơ cấu dùng khí nén hoặc dây thun đàn hồi"
  ]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Sec. 11.12 & 11.16.1 (p. 27), robot chỉ được dùng pin, khí nén và lực đàn hồi; nghiêm cấm ắc-quy chì-axit (lead-acid), pin dán keo không tháo kiểm tra được, vật liệu nổ hoặc nguồn nhiệt cao.',
  rule_reference = 'Rulebook V1.1 · Sec. 11.12 & Sec. 11.16.1 (p. 27)'
WHERE code = 'RB27-Q77';

-- RB27-Q78: Thay câu trùng 4 khối bằng quy tắc cơ cấu hút chân không (Sec. 11.18)
UPDATE public.robocon_quiz_questions
SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  is_knockout = false,
  question_text = 'Quy định của Ban Tổ chức đối với việc lắp đặt cơ cấu giác hút chân không (suction) để gắp khối trên robot (Mục 11.18) là gì?',
  options = '[
    "Cấm tuyệt đối mọi bơm hút chân không vì có thể làm rách thùng carton Khối Đất",
    "Chỉ cho phép TR dùng giác hút để lấy khối, nghiêm cấm trang bị giác hút trên BR",
    "Được phép dùng miễn không để lại vết chất bám hoặc làm hư hại sân và vật thể",
    "Chỉ được phép dùng với Khối Trời (220 g), không được dùng để nhấc Khối Đất"
  ]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Sec. 11.18 (p. 27), đội được phép sử dụng cơ cấu hút chân không miễn là không để lại dấu vết/chất bám dính hoặc gây hư hại cho mặt sân thi đấu và các vật phẩm.',
  rule_reference = 'Rulebook V1.1 · Sec. 11.18 (p. 27)'
WHERE code = 'RB27-Q78';

-- RB27-Q79: Thay câu trùng cố ý vô hiệu hóa Sky Block bằng thẩm quyền quyết định chung & hỏi đáp chính thức (Sec. 13.1 & 13.3)
UPDATE public.robocon_quiz_questions
SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  is_knockout = false,
  question_text = 'Đối với các tình huống phát sinh trên sân chưa được nêu rõ trong Rulebook, ai là người đưa ra quyết định cuối cùng và kênh giải đáp thắc mắc chính thức nằm ở đâu?',
  options = '[
    "Các đội trưởng hai bên tự thương lượng hòa giải trước khi trọng tài bấm còi",
    "Ban Giám khảo và Ban Tổ chức quyết định cuối cùng; câu hỏi gửi qua website chính thức",
    "Tổ trọng tài phụ trách chấm sân tự biểu quyết theo đa số ngay tại khu vực kỹ thuật",
    "Áp dụng lại nguyên văn điều lệ của mùa giải ABU Robocon năm trước đó làm căn cứ"
  ]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Sec. 13.1 & Sec. 13.3 (p. 29), mọi tình huống chưa được đề cập rõ trong Rulebook thuộc quyền quyết định cuối cùng của Ban Giám khảo và Ban Tổ chức; thắc mắc chính thức gửi qua website ABU Robocon 2027 (mục FAQ).',
  rule_reference = 'Rulebook V1.1 · Sec. 13.1 & Sec. 13.3 (p. 29)'
WHERE code = 'RB27-Q79';

UPDATE public.robocon_quiz_questions
SET rule_reference = 'Rulebook V1.1 · Sec. 10.4 (p. 25) & Sec. 11.17 (p. 27)'
WHERE code = 'RB27-Q80';

COMMIT;
