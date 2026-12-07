-- Migration: 20261207150000_robocon_quiz_manual_rounds.sql
-- Description: Chuyển hoàn toàn sang mở đợt kiểm tra thủ công theo nhu cầu của Admin,
--              bỏ tự động tạo 2 đợt cố định mỗi tuần, dọn đợt auto chưa có bài làm,
--              bổ sung bộ lọc chủ đề (category_filter) khi mở đợt & chọn câu hỏi ngẫu nhiên.

-- 1. Thêm cột category_filter cho bảng đợt kiểm tra
ALTER TABLE public.robocon_quiz_rounds
  ADD COLUMN IF NOT EXISTS category_filter text DEFAULT NULL;

-- 2. Xóa các đợt tự động cũ chưa có lượt làm bài nào
DELETE FROM public.robocon_quiz_rounds r
WHERE r.mode = 'auto'
  AND NOT EXISTS (
    SELECT 1 FROM public.robocon_quiz_attempts a WHERE a.round_id = r.id
  );

-- 3. Cập nhật get_student_quiz_overview(): bỏ ensure_current_weekly_quiz_round() và trả thêm category_filter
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

-- 4. Cập nhật admin_get_quiz_dashboard(uuid): bỏ ensure_current_weekly_quiz_round()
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
          'started_at', row_res.started_at,
          'submitted_at', row_res.submitted_at
        )
        ORDER BY (row_res.attempt_id IS NOT NULL) DESC, row_res.score DESC NULLS LAST, row_res.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_results
    FROM (
      -- Toàn bộ sinh viên active
      SELECT
        s.mssv,
        s.name,
        EXISTS (SELECT 1 FROM public.admin_mssv am WHERE am.mssv = s.mssv) AS is_admin,
        a.id AS attempt_id,
        coalesce(a.status, 'not_started') AS status,
        a.score,
        a.total_questions,
        CASE WHEN a.id IS NOT NULL AND a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1) ELSE NULL END AS percentage,
        a.started_at,
        a.submitted_at
      FROM public.students s
      LEFT JOIN public.robocon_quiz_attempts a
        ON a.mssv = s.mssv AND a.round_id = v_selected_round_id
      WHERE s.is_active = true

      UNION ALL

      -- Tài khoản Admin/GV không có trong bảng students nhưng đã tham gia làm bài trong đợt này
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

-- 5. Cập nhật admin_get_quiz_history(int): bỏ ensure_current_weekly_quiz_round() và trả thêm category_filter
CREATE OR REPLACE FUNCTION public.admin_get_quiz_history(p_limit int DEFAULT 100)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_lim int := GREATEST(1, LEAST(300, coalesce(p_limit, 100)));
  v_rounds_summary jsonb := '[]'::jsonb;
  v_attempts_log jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xem lịch sử kiểm tra.');
  END IF;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rs.id,
        'round_key', rs.round_key,
        'title', rs.title,
        'mode', rs.mode,
        'category_filter', rs.category_filter,
        'question_count', rs.question_count,
        'duration_minutes', rs.duration_minutes,
        'opens_at', rs.opens_at,
        'closes_at', rs.closes_at,
        'is_open', rs.is_open,
        'created_by', rs.created_by,
        'attempt_count', rs.attempt_count,
        'submitted_count', rs.submitted_count,
        'avg_percentage', rs.avg_percentage,
        'pass_count', rs.pass_count
      )
      ORDER BY rs.opens_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_rounds_summary
  FROM (
    SELECT
      r.*,
      count(a.id)::int AS attempt_count,
      count(a.id) FILTER (WHERE a.status IN ('submitted', 'expired'))::int AS submitted_count,
      coalesce(
        round(
          avg(
            CASE
              WHEN a.status IN ('submitted', 'expired') AND a.total_questions > 0
              THEN (a.score::numeric * 100.0) / a.total_questions
            END
          ),
          1
        ),
        0
      ) AS avg_percentage,
      count(a.id) FILTER (
        WHERE a.status IN ('submitted', 'expired')
          AND a.total_questions > 0
          AND ((a.score::numeric * 100.0) / a.total_questions) >= 70
      )::int AS pass_count
    FROM public.robocon_quiz_rounds r
    LEFT JOIN public.robocon_quiz_attempts a ON a.round_id = r.id
    GROUP BY r.id
    ORDER BY r.opens_at DESC
    LIMIT 50
  ) rs;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'attempt_id', al.attempt_id,
        'round_id', al.round_id,
        'round_title', al.round_title,
        'round_mode', al.round_mode,
        'mssv', al.mssv,
        'full_name', al.full_name,
        'is_admin', al.is_admin,
        'status', al.status,
        'score', al.score,
        'total_questions', al.total_questions,
        'percentage', al.percentage,
        'started_at', al.started_at,
        'submitted_at', al.submitted_at
      )
      ORDER BY al.sort_ts DESC
    ),
    '[]'::jsonb
  )
  INTO v_attempts_log
  FROM (
    SELECT
      a.id AS attempt_id,
      r.id AS round_id,
      r.title AS round_title,
      r.mode AS round_mode,
      a.mssv,
      coalesce(
        nullif(btrim(s.name), ''),
        (SELECT nullif(btrim(p.full_name), '') FROM public.profiles p WHERE p.mssv = a.mssv LIMIT 1),
        a.mssv
      ) AS full_name,
      EXISTS (SELECT 1 FROM public.admin_mssv am WHERE am.mssv = a.mssv) AS is_admin,
      a.status,
      a.score,
      a.total_questions,
      CASE
        WHEN a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1)
        ELSE 0
      END AS percentage,
      a.started_at,
      a.submitted_at,
      coalesce(a.submitted_at, a.started_at) AS sort_ts
    FROM public.robocon_quiz_attempts a
    JOIN public.robocon_quiz_rounds r ON r.id = a.round_id
    LEFT JOIN public.students s ON s.mssv = a.mssv
    ORDER BY coalesce(a.submitted_at, a.started_at) DESC
    LIMIT v_lim
  ) al;

  RETURN jsonb_build_object(
    'ok', true,
    'rounds_summary', v_rounds_summary,
    'attempts_log', v_attempts_log,
    'server_now', now()
  );
END;
$$;

-- 6. Xóa hàm tự động mở đợt hàng tuần không còn sử dụng
DROP FUNCTION IF EXISTS public.ensure_current_weekly_quiz_round();

-- 7. Thay thế admin_open_quiz_round với tham số p_category_filter
DROP FUNCTION IF EXISTS public.admin_open_quiz_round(text, int, int, int);

CREATE OR REPLACE FUNCTION public.admin_open_quiz_round(
  p_title text,
  p_question_count int DEFAULT 10,
  p_duration_minutes int DEFAULT 10,
  p_hours_open int DEFAULT 48,
  p_category_filter text DEFAULT NULL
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

  IF v_title = '' THEN
    v_title := 'Kiểm tra Luật Robocon 2027 (' ||
               to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') || ')';
    IF v_cat_filter IS NOT NULL THEN
      v_title := v_title || ' — ' || v_cat_filter;
    END IF;
  END IF;

  SELECT coalesce(nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
    INTO v_admin_name
  FROM public.profiles p WHERE p.user_id = v_uid;

  v_key := 'MANUAL-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(gen_random_uuid()::text, 1, 6);

  INSERT INTO public.robocon_quiz_rounds (
    round_key, title, mode, category_filter, question_count, duration_minutes, opens_at, closes_at, is_open, created_by
  )
  VALUES (
    v_key,
    v_title,
    'manual',
    v_cat_filter,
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

-- 8. Cập nhật start_robocon_quiz_attempt: lọc theo category_filter của đợt nếu có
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

  -- Kiểm tra đã có attempt chưa (chống F5 đổi đề)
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

    -- Resume đúng đề cũ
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
    SELECT id, code, category, difficulty, question_text, options
    FROM public.robocon_quiz_questions
    WHERE is_active = true
      AND (v_round.category_filter IS NULL OR category = v_round.category_filter)
    ORDER BY random()
    LIMIT v_take_count
  LOOP
    -- Random hóa thứ tự 4 đáp án (0..3) cho từng câu hỏi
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

-- 9. Cấp quyền EXECUTE chuẩn cho các RPC
REVOKE ALL ON FUNCTION public.get_student_quiz_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_student_quiz_overview() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.start_robocon_quiz_attempt(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_robocon_quiz_attempt(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_open_quiz_round(text, int, int, int, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_open_quiz_round(text, int, int, int, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_quiz_dashboard(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_quiz_dashboard(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_quiz_history(int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_quiz_history(int) TO authenticated, service_role;
