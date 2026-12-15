-- Migration: 20261215100500_raise_quiz_round_question_limit.sql
-- Description: Nâng giới hạn số câu hỏi mỗi đợt kiểm tra từ 50 lên 200 câu
--              (để Admin có thể tạo đề 60, 80 câu hoặc toàn bộ ngân hàng).

BEGIN;

ALTER TABLE public.robocon_quiz_rounds
  DROP CONSTRAINT IF EXISTS robocon_quiz_rounds_question_count_check;

ALTER TABLE public.robocon_quiz_rounds
  ADD CONSTRAINT robocon_quiz_rounds_question_count_check
  CHECK (question_count BETWEEN 1 AND 200);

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
  v_qcount int := GREATEST(1, LEAST(200, coalesce(p_question_count, 10)));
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

GRANT EXECUTE ON FUNCTION public.admin_open_quiz_round(text, int, int, int, text, text[]) TO authenticated;

COMMIT;
