-- Migration: 20261211083000_admin_adjust_attendance_fine.sql
-- Cho phép Admin chỉnh trực tiếp tiền phạt của sinh viên trong phiên (VD: giảm về 0đ do web lag không quét được).

BEGIN;

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS fine_override boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fine_override_reason text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.admin_set_attendance_fine(
  p_session_id text,
  p_mssv text,
  p_total_fine_vnd integer,
  p_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_fine integer := coalesce(p_total_fine_vnd, 0);
  v_reason text := left(btrim(coalesce(p_reason, '')), 200);
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Chỉ Admin mới có quyền chỉnh tiền phạt.');
  END IF;

  IF v_fine < 0 OR v_fine > 500000 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_FINE', 'message', 'Tiền phạt phải nằm trong khoảng 0đ đến 500.000đ.');
  END IF;

  SELECT * INTO v_session
  FROM public.sessions
  WHERE id::text = btrim(coalesce(p_session_id, ''));

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Không tìm thấy phiên điểm danh.');
  END IF;

  SELECT * INTO v_att
  FROM public.attendance
  WHERE session_id = v_session.id
    AND upper(btrim(mssv)) = upper(v_mssv)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Sinh viên chưa có bản ghi điểm danh trong phiên này. Hãy chọn trạng thái trước.');
  END IF;

  UPDATE public.attendance
  SET
    total_fine_vnd = v_fine,
    late_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(late_fine_vnd, 0), v_fine) END,
    early_leave_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(early_leave_fine_vnd, 0), v_fine) END,
    absent_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(absent_fine_vnd, 0), v_fine) END,
    fine_override = true,
    fine_override_reason = v_reason
  WHERE id = v_att.id
  RETURNING * INTO v_att;

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Đã cập nhật tiền phạt thành ' || v_fine || 'đ.',
    'mssv', v_att.mssv,
    'total_fine_vnd', v_att.total_fine_vnd,
    'late_fine_vnd', v_att.late_fine_vnd,
    'early_leave_fine_vnd', v_att.early_leave_fine_vnd,
    'absent_fine_vnd', v_att.absent_fine_vnd,
    'fine_override', v_att.fine_override,
    'fine_override_reason', v_att.fine_override_reason
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_set_attendance_fine(text, text, integer, text) TO authenticated;

COMMIT;
