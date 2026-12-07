-- Migration: 20261207140000_robocon_quiz_admin_play_history_delete.sql
-- Description: Cho phép Admin làm bài kiểm tra (gỡ FK sang students), bổ sung RPC xóa đợt,
--              xóa lượt làm bài, và xem lịch sử tổng hợp xuyên suốt các đợt.

-- 1. Gỡ FK bắt buộc mssv phải nằm trong students (vì một số tài khoản Admin/GV chỉ có trong profiles & admin_mssv)
ALTER TABLE public.robocon_quiz_attempts
  DROP CONSTRAINT IF EXISTS robocon_quiz_attempts_mssv_fkey;

-- 2. RPC Xóa đợt kiểm tra (kèm đếm số lượt bài làm bị xóa theo cascade)
CREATE OR REPLACE FUNCTION public.admin_delete_quiz_round(p_round_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_deleted_attempts int := 0;
  v_title text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xóa đợt kiểm tra.');
  END IF;

  SELECT title INTO v_title FROM public.robocon_quiz_rounds WHERE id = p_round_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy đợt kiểm tra.');
  END IF;

  SELECT count(*)::int INTO v_deleted_attempts
  FROM public.robocon_quiz_attempts
  WHERE round_id = p_round_id;

  DELETE FROM public.robocon_quiz_rounds WHERE id = p_round_id;

  RETURN jsonb_build_object(
    'ok', true,
    'deleted_round_id', p_round_id,
    'deleted_title', v_title,
    'deleted_attempts', v_deleted_attempts
  );
END;
$$;

-- 3. RPC Xóa một lượt làm bài cụ thể (cho làm lại hoặc dọn bài test)
CREATE OR REPLACE FUNCTION public.admin_delete_quiz_attempt(p_attempt_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_mssv text;
  v_round_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xóa lượt làm bài.');
  END IF;

  DELETE FROM public.robocon_quiz_attempts
  WHERE id = p_attempt_id
  RETURNING mssv, round_id INTO v_mssv, v_round_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy lượt làm bài.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'deleted_attempt_id', p_attempt_id,
    'mssv', v_mssv,
    'round_id', v_round_id
  );
END;
$$;

-- 4. RPC Lịch sử tổng hợp (danh sách các đợt + nhật ký các lượt làm bài gần nhất)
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

  PERFORM public.ensure_current_weekly_quiz_round();

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rs.id,
        'round_key', rs.round_key,
        'title', rs.title,
        'mode', rs.mode,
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

-- 5. Cập nhật admin_get_quiz_dashboard: bổ sung attempt_count cho từng đợt + hiển thị cả Admin làm bài trong kết quả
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

-- 6. Cấp quyền thực thi RPC mới
REVOKE ALL ON FUNCTION public.admin_delete_quiz_round(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_quiz_round(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_delete_quiz_attempt(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_quiz_attempt(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_get_quiz_history(int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_quiz_history(int) TO authenticated, service_role;
