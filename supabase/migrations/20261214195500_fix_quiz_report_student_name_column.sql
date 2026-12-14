-- Migration: 20261214195500_fix_quiz_report_student_name_column.sql
-- Description: Sửa lỗi `column s.full_name does not exist` trong các RPC báo cáo câu hỏi sai
--              (`student_report_quiz_question` và `admin_reply_quiz_report`) vì bảng `public.students`
--              dùng cột `name` (còn `full_name` nằm ở `public.profiles`).

BEGIN;

CREATE OR REPLACE FUNCTION public.student_report_quiz_question(
  p_question_id uuid DEFAULT NULL,
  p_question_code text DEFAULT '',
  p_reason text DEFAULT '',
  p_category_tag text DEFAULT 'Mâu thuẫn luật',
  p_attempt_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_name text;
  v_reason text := trim(coalesce(p_reason, ''));
  v_tag text := trim(coalesce(p_category_tag, 'Mâu thuẫn luật'));
  v_qid uuid := p_question_id;
  v_qcode text := trim(coalesce(p_question_code, ''));
  v_qtext text := '';
  v_round_id uuid := NULL;
  v_report_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT
    p.mssv,
    coalesce(nullif(btrim(s.name), ''), nullif(btrim(p.full_name), ''), p.mssv)
  INTO v_mssv, v_name
  FROM public.profiles p
  LEFT JOIN public.students s ON s.mssv = p.mssv
  WHERE p.user_id = v_uid;

  IF v_mssv IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy hồ sơ thành viên.');
  END IF;

  IF char_length(v_reason) < 5 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Vui lòng nhập lý do chi tiết ít nhất 5 ký tự.');
  END IF;

  IF char_length(v_reason) > 1500 THEN
    v_reason := left(v_reason, 1500);
  END IF;

  IF v_tag = '' THEN
    v_tag := 'Mâu thuẫn luật';
  END IF;

  IF v_qid IS NOT NULL THEN
    SELECT id, code, question_text INTO v_qid, v_qcode, v_qtext
    FROM public.robocon_quiz_questions
    WHERE id = v_qid;
  ELSIF v_qcode <> '' THEN
    SELECT id, code, question_text INTO v_qid, v_qcode, v_qtext
    FROM public.robocon_quiz_questions
    WHERE code = v_qcode;
  END IF;

  IF p_attempt_id IS NOT NULL THEN
    SELECT round_id INTO v_round_id
    FROM public.robocon_quiz_attempts
    WHERE id = p_attempt_id AND (mssv = v_mssv OR public.is_admin());
  END IF;

  INSERT INTO public.robocon_quiz_question_reports (
    question_id, question_code, attempt_id, round_id,
    reporter_mssv, reporter_name, category_tag, reason, question_snapshot, status
  ) VALUES (
    v_qid,
    coalesce(nullif(v_qcode, ''), 'UNKNOWN'),
    p_attempt_id,
    v_round_id,
    v_mssv,
    coalesce(v_name, v_mssv),
    v_tag,
    v_reason,
    coalesce(v_qtext, ''),
    'open'
  )
  RETURNING id INTO v_report_id;

  RETURN jsonb_build_object(
    'ok', true,
    'report_id', v_report_id,
    'status', 'open',
    'message', 'Đã gửi báo cáo câu hỏi tới Admin. Cảm ơn bạn đã góp ý!'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reply_quiz_report(
  p_report_id uuid,
  p_reply text,
  p_status text DEFAULT 'replied'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin_name text := 'Admin';
  v_reply text := trim(coalesce(p_reply, ''));
  v_status text := trim(coalesce(p_status, 'replied'));
  v_updated public.robocon_quiz_question_reports%rowtype;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền phản hồi báo cáo.');
  END IF;

  IF v_status NOT IN ('open', 'replied', 'resolved', 'dismissed') THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Trạng thái không hợp lệ.');
  END IF;

  IF char_length(v_reply) > 2000 THEN
    v_reply := left(v_reply, 2000);
  END IF;

  SELECT coalesce(nullif(btrim(s.name), ''), nullif(btrim(p.full_name), ''), p.mssv, 'Admin')
  INTO v_admin_name
  FROM public.profiles p
  LEFT JOIN public.students s ON s.mssv = p.mssv
  WHERE p.user_id = v_uid;

  UPDATE public.robocon_quiz_question_reports
  SET
    admin_reply = v_reply,
    status = v_status,
    replied_by = coalesce(v_admin_name, 'Admin'),
    replied_at = now(),
    updated_at = now()
  WHERE id = p_report_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy báo cáo cần phản hồi.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Đã lưu phản hồi cho báo cáo.',
    'report', jsonb_build_object(
      'id', v_updated.id,
      'status', v_updated.status,
      'admin_reply', v_updated.admin_reply,
      'replied_by', v_updated.replied_by,
      'replied_at', v_updated.replied_at
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.student_report_quiz_question(uuid, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reply_quiz_report(uuid, text, text) TO authenticated;

COMMIT;
