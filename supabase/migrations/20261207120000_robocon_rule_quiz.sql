-- Migration: 20261207120000_robocon_rule_quiz.sql
-- Description: Module kiểm tra Luật ABU Robocon 2027 (2 đợt cố định/tuần + Admin mở đợt thủ công,
--              random câu hỏi & thứ tự đáp án server-side, chống F5 đổi đề, chấm điểm & RLS chặt chẽ).

-- ==========================================================
-- 1. TABLES
-- ==========================================================

CREATE TABLE IF NOT EXISTS public.robocon_quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  category text NOT NULL DEFAULT 'Chung',
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_text text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) = 4),
  correct_index int NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  explanation text NOT NULL DEFAULT '',
  rule_reference text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.robocon_quiz_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_key text UNIQUE NOT NULL,
  title text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('auto', 'manual')),
  question_count int NOT NULL DEFAULT 10 CHECK (question_count BETWEEN 1 AND 50),
  duration_minutes int NOT NULL DEFAULT 10 CHECK (duration_minutes BETWEEN 1 AND 120),
  opens_at timestamptz NOT NULL,
  closes_at timestamptz NOT NULL,
  is_open boolean NOT NULL DEFAULT true,
  created_by text DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.robocon_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id uuid NOT NULL REFERENCES public.robocon_quiz_rounds(id) ON DELETE CASCADE,
  mssv text NOT NULL REFERENCES public.students(mssv) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'expired')),
  questions_snapshot jsonb NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score int NOT NULL DEFAULT 0,
  total_questions int NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  submitted_at timestamptz,
  CONSTRAINT uq_robocon_quiz_attempt UNIQUE (round_id, mssv)
);

-- ==========================================================
-- 2. INDEXES & TRIGGERS
-- ==========================================================

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_questions_active_cat
  ON public.robocon_quiz_questions (is_active, category);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_rounds_open_window
  ON public.robocon_quiz_rounds (is_open, opens_at DESC, closes_at DESC);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_attempts_round_mssv
  ON public.robocon_quiz_attempts (round_id, mssv);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_attempts_mssv_started
  ON public.robocon_quiz_attempts (mssv, started_at DESC);

CREATE OR REPLACE FUNCTION public.set_robocon_quiz_question_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  new.updated_at = now();
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_robocon_quiz_questions_updated_at ON public.robocon_quiz_questions;
CREATE TRIGGER trg_robocon_quiz_questions_updated_at
  BEFORE UPDATE ON public.robocon_quiz_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_robocon_quiz_question_updated_at();

-- ==========================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ==========================================================

ALTER TABLE public.robocon_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.robocon_quiz_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.robocon_quiz_attempts ENABLE ROW LEVEL SECURITY;

-- Ngân hàng câu hỏi & đáp án đúng: CHỈ Admin được xem/sửa trực tiếp; sinh viên KHÔNG bao giờ đọc thẳng được bảng này.
DROP POLICY IF EXISTS "robocon_quiz_questions_admin_all" ON public.robocon_quiz_questions;
CREATE POLICY "robocon_quiz_questions_admin_all"
  ON public.robocon_quiz_questions
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Các đợt kiểm tra: người dùng đăng nhập xem được danh sách đợt; chỉ Admin tạo/sửa/xóa.
DROP POLICY IF EXISTS "robocon_quiz_rounds_select_auth" ON public.robocon_quiz_rounds;
CREATE POLICY "robocon_quiz_rounds_select_auth"
  ON public.robocon_quiz_rounds
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "robocon_quiz_rounds_admin_write" ON public.robocon_quiz_rounds;
CREATE POLICY "robocon_quiz_rounds_admin_write"
  ON public.robocon_quiz_rounds
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Bài làm: chỉ Admin hoặc chính chủ sinh viên được SELECT; mọi ghi/chấm điểm qua RPC SECURITY DEFINER.
DROP POLICY IF EXISTS "robocon_quiz_attempts_select_own_or_admin" ON public.robocon_quiz_attempts;
CREATE POLICY "robocon_quiz_attempts_select_own_or_admin"
  ON public.robocon_quiz_attempts
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR mssv = (SELECT p.mssv FROM public.profiles p WHERE p.user_id = auth.uid())
  );

REVOKE ALL ON TABLE public.robocon_quiz_questions FROM public, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.robocon_quiz_questions TO authenticated;
GRANT ALL ON TABLE public.robocon_quiz_questions TO service_role;

REVOKE ALL ON TABLE public.robocon_quiz_rounds FROM public, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.robocon_quiz_rounds TO authenticated;
GRANT ALL ON TABLE public.robocon_quiz_rounds TO service_role;

REVOKE ALL ON TABLE public.robocon_quiz_attempts FROM public, anon;
GRANT SELECT ON TABLE public.robocon_quiz_attempts TO authenticated;
GRANT ALL ON TABLE public.robocon_quiz_attempts TO service_role;

-- ==========================================================
-- 4. INTERNAL HELPER FUNCTIONS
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
          'question_text', item->>'question_text',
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

REVOKE ALL ON FUNCTION public._robocon_quiz_build_client_questions(jsonb) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public._robocon_quiz_finalize_and_review(uuid, jsonb, text) FROM public, anon, authenticated;

-- ==========================================================
-- 5. PUBLIC / STUDENT RPC FUNCTIONS
-- ==========================================================

CREATE OR REPLACE FUNCTION public.ensure_current_weekly_quiz_round()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_local_now timestamp := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh');
  v_iso_year int := EXTRACT(ISOYEAR FROM v_local_now)::int;
  v_iso_week int := EXTRACT(WEEK FROM v_local_now)::int;
  v_iso_dow int := EXTRACT(ISODOW FROM v_local_now)::int; -- 1=Mon .. 7=Sun
  v_week_monday date;
  v_round_no int;
  v_round_key text;
  v_title text;
  v_opens_at timestamptz;
  v_closes_at timestamptz;
  v_round public.robocon_quiz_rounds%rowtype;
BEGIN
  v_week_monday := (v_local_now::date - (v_iso_dow - 1));

  IF v_iso_dow <= 3 THEN
    v_round_no := 1;
    v_opens_at := (v_week_monday::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh');
    v_closes_at := (((v_week_monday + 2)::timestamp + time '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh');
    v_title := format('Kiểm tra Luật Robocon 2027 — Tuần %s (Đợt 1: T2–T4)', lpad(v_iso_week::text, 2, '0'));
  ELSE
    v_round_no := 2;
    v_opens_at := ((v_week_monday + 3)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh');
    v_closes_at := (((v_week_monday + 6)::timestamp + time '23:59:59') AT TIME ZONE 'Asia/Ho_Chi_Minh');
    v_title := format('Kiểm tra Luật Robocon 2027 — Tuần %s (Đợt 2: T5–CN)', lpad(v_iso_week::text, 2, '0'));
  END IF;

  v_round_key := format('AUTO-%s-W%s-R%s', v_iso_year, lpad(v_iso_week::text, 2, '0'), v_round_no);

  INSERT INTO public.robocon_quiz_rounds (
    round_key, title, mode, question_count, duration_minutes, opens_at, closes_at, is_open, created_by
  )
  VALUES (
    v_round_key, v_title, 'auto', 10, 10, v_opens_at, v_closes_at, true, 'system'
  )
  ON CONFLICT (round_key) DO NOTHING;

  SELECT * INTO v_round FROM public.robocon_quiz_rounds WHERE round_key = v_round_key;

  RETURN to_jsonb(v_round);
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

  PERFORM public.ensure_current_weekly_quiz_round();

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
  WHERE is_active = true;

  IF v_active_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Ngân hàng câu hỏi hiện đang trống. Liên hệ Admin.');
  END IF;

  v_take_count := LEAST(v_round.question_count, v_active_count);

  FOR v_q IN
    SELECT id, code, category, difficulty, question_text, options
    FROM public.robocon_quiz_questions
    WHERE is_active = true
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

CREATE OR REPLACE FUNCTION public.save_robocon_quiz_progress(
  p_attempt_id uuid,
  p_answers jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_attempt public.robocon_quiz_attempts%rowtype;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  SELECT * INTO v_attempt FROM public.robocon_quiz_attempts WHERE id = p_attempt_id;

  IF NOT FOUND OR v_attempt.mssv <> v_mssv THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy bài làm hợp lệ.');
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bài làm đã được nộp trước đó.');
  END IF;

  IF now() > v_attempt.expires_at + interval '15 seconds' THEN
    RETURN jsonb_build_object('ok', false, 'expired', true, 'message', 'Đã hết thời gian làm bài.');
  END IF;

  UPDATE public.robocon_quiz_attempts
  SET answers = coalesce(p_answers, '{}'::jsonb)
  WHERE id = p_attempt_id;

  RETURN jsonb_build_object('ok', true, 'saved_at', now());
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_robocon_quiz_attempt(
  p_attempt_id uuid,
  p_answers jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_attempt public.robocon_quiz_attempts%rowtype;
  v_target_status text := 'submitted';
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  SELECT * INTO v_attempt FROM public.robocon_quiz_attempts WHERE id = p_attempt_id;

  IF NOT FOUND OR (v_attempt.mssv <> v_mssv AND NOT public.is_admin()) THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không có quyền nộp bài này.');
  END IF;

  IF v_attempt.status IN ('submitted', 'expired') THEN
    RETURN public._robocon_quiz_finalize_and_review(p_attempt_id, NULL, v_attempt.status);
  END IF;

  IF now() > v_attempt.expires_at + interval '15 seconds' THEN
    v_target_status := 'expired';
  END IF;

  RETURN public._robocon_quiz_finalize_and_review(p_attempt_id, p_answers, v_target_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_robocon_quiz_attempt_review(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_attempt public.robocon_quiz_attempts%rowtype;
  v_round_title text;
  v_student_name text;
  v_res jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  SELECT * INTO v_attempt FROM public.robocon_quiz_attempts WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy bài làm.');
  END IF;

  IF NOT public.is_admin() AND v_attempt.mssv <> v_mssv THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn không có quyền xem bài làm này.');
  END IF;

  IF v_attempt.status = 'in_progress' AND NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bài làm đang diễn ra, chưa thể xem đáp án.');
  END IF;

  SELECT r.title INTO v_round_title FROM public.robocon_quiz_rounds r WHERE r.id = v_attempt.round_id;
  SELECT s.name INTO v_student_name FROM public.students s WHERE s.mssv = v_attempt.mssv;

  v_res := public._robocon_quiz_finalize_and_review(p_attempt_id, NULL, v_attempt.status);
  RETURN v_res || jsonb_build_object(
    'round_title', coalesce(v_round_title, ''),
    'student_name', coalesce(v_student_name, v_attempt.mssv)
  );
END;
$$;

-- ==========================================================
-- 6. ADMIN RPC FUNCTIONS
-- ==========================================================

CREATE OR REPLACE FUNCTION public.admin_open_quiz_round(
  p_title text,
  p_question_count int DEFAULT 10,
  p_duration_minutes int DEFAULT 10,
  p_hours_open int DEFAULT 48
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
  v_round public.robocon_quiz_rounds%rowtype;
  v_key text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền mở đợt kiểm tra.');
  END IF;

  IF v_title = '' THEN
    v_title := 'Kiểm tra Luật Robocon 2027 (Đợt đột xuất ' ||
               to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM HH24:MI') || ')';
  END IF;

  SELECT coalesce(nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
    INTO v_admin_name
  FROM public.profiles p WHERE p.user_id = v_uid;

  v_key := 'MANUAL-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') || '-' || substr(gen_random_uuid()::text, 1, 6);

  INSERT INTO public.robocon_quiz_rounds (
    round_key, title, mode, question_count, duration_minutes, opens_at, closes_at, is_open, created_by
  )
  VALUES (
    v_key,
    v_title,
    'manual',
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

CREATE OR REPLACE FUNCTION public.admin_toggle_quiz_round(
  p_round_id uuid,
  p_is_open boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_round public.robocon_quiz_rounds%rowtype;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền thao tác đợt kiểm tra.');
  END IF;

  UPDATE public.robocon_quiz_rounds
  SET
    is_open = coalesce(p_is_open, NOT is_open),
    closes_at = CASE
      WHEN coalesce(p_is_open, false) = true AND closes_at < now() THEN now() + interval '24 hours'
      ELSE closes_at
    END
  WHERE id = p_round_id
  RETURNING * INTO v_round;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt kiểm tra.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'round', to_jsonb(v_round));
END;
$$;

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
  p_is_active boolean DEFAULT true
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
      is_active = coalesce(p_is_active, true)
    WHERE id = p_id
    RETURNING * INTO v_row;
  ELSE
    INSERT INTO public.robocon_quiz_questions (
      code, category, difficulty, question_text, options, correct_index, explanation, rule_reference, is_active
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
      is_active = excluded.is_active
    RETURNING * INTO v_row;
  END IF;

  RETURN jsonb_build_object('ok', true, 'question', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_quiz_question(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xóa câu hỏi.');
  END IF;

  DELETE FROM public.robocon_quiz_questions WHERE id = p_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy câu hỏi.');
  END IF;

  RETURN jsonb_build_object('ok', true);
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

    IF v_qtext = '' OR jsonb_typeof(v_opts) <> 'array' OR jsonb_array_length(v_opts) <> 4 OR v_cidx < 0 OR v_cidx > 3 THEN
      CONTINUE;
    END IF;

    v_code := btrim(coalesce(v_item->>'code', ''));
    IF v_code = '' THEN
      v_code := 'RB27-IMP-' || substr(md5(v_qtext), 1, 10);
    END IF;

    INSERT INTO public.robocon_quiz_questions (
      code, category, difficulty, question_text, options, correct_index, explanation, rule_reference, is_active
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
      is_active = excluded.is_active;

    v_imported := v_imported + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'imported_count', v_imported);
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

  PERFORM public.ensure_current_weekly_quiz_round();

  SELECT coalesce(
    jsonb_agg(to_jsonb(r) ORDER BY r.opens_at DESC),
    '[]'::jsonb
  )
  INTO v_rounds
  FROM (
    SELECT * FROM public.robocon_quiz_rounds
    ORDER BY opens_at DESC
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
          'mssv', s.mssv,
          'name', s.name,
          'attempt_id', a.id,
          'status', coalesce(a.status, 'not_started'),
          'score', a.score,
          'total_questions', a.total_questions,
          'percentage', CASE WHEN a.id IS NOT NULL AND a.total_questions > 0 THEN round((a.score::numeric * 100.0) / a.total_questions, 1) ELSE NULL END,
          'started_at', a.started_at,
          'submitted_at', a.submitted_at
        )
        ORDER BY (a.id IS NOT NULL) DESC, a.score DESC NULLS LAST, s.name ASC
      ),
      '[]'::jsonb
    )
    INTO v_results
    FROM public.students s
    LEFT JOIN public.robocon_quiz_attempts a
      ON a.mssv = s.mssv AND a.round_id = v_selected_round_id
    WHERE s.is_active = true;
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

-- ==========================================================
-- 7. RPC EXECUTE GRANTS
-- ==========================================================

REVOKE ALL ON FUNCTION public.ensure_current_weekly_quiz_round() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ensure_current_weekly_quiz_round() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_student_quiz_overview() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_student_quiz_overview() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.start_robocon_quiz_attempt(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_robocon_quiz_attempt(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.save_robocon_quiz_progress(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_robocon_quiz_progress(uuid, jsonb) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.submit_robocon_quiz_attempt(uuid, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.submit_robocon_quiz_attempt(uuid, jsonb) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_robocon_quiz_attempt_review(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_robocon_quiz_attempt_review(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_open_quiz_round(text, int, int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_open_quiz_round(text, int, int, int) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_toggle_quiz_round(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_toggle_quiz_round(uuid, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_quiz_question(uuid, text, text, text, text, jsonb, int, text, text, boolean) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_delete_quiz_question(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_quiz_question(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_import_quiz_questions(jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_import_quiz_questions(jsonb) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_quiz_dashboard(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_quiz_dashboard(uuid) TO authenticated, service_role;
