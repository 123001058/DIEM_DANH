-- Migration: 20261230140500_edit_fine_override_excused.sql
-- Description:
--   Bo sung tham so p_mark_excused cho public.admin_set_attendance_fine
--   de khi Admin mo popup "Chinh tien phat" tren SV dang "vang khong phep" (auto 100k)
--   hoac "chua diem danh", co the chon de thang thanh "vang co phep" (0d, bo phat 100k).

BEGIN;

DROP FUNCTION IF EXISTS public.admin_set_attendance_fine(text, text, integer, text);

CREATE OR REPLACE FUNCTION public.admin_set_attendance_fine(
  p_session_id text,
  p_mssv text,
  p_total_fine_vnd integer,
  p_reason text DEFAULT ''::text,
  p_mark_excused boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_mark_excused boolean := coalesce(p_mark_excused, false);
  v_fine integer := CASE WHEN v_mark_excused THEN 0 ELSE coalesce(p_total_fine_vnd, 0) END;
  v_reason text := left(btrim(coalesce(p_reason, '')), 200);
  v_eff_reason text := CASE WHEN v_mark_excused AND v_reason = '' THEN 'Vắng có phép' ELSE v_reason END;
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
  v_name text;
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

  IF v_mark_excused THEN
    UPDATE public.attendance
    SET
      status = 'vắng có phép',
      category = CASE WHEN coalesce(category, '') IN ('Học trường', 'Lịch ngoài') THEN category ELSE 'Xin nghỉ' END,
      note = CASE WHEN coalesce(btrim(note), '') = '' THEN v_eff_reason ELSE note END,
      late_minutes = 0,
      late_fine_vnd = 0,
      early_leave = false,
      early_leave_fine_vnd = 0,
      absent_fine_vnd = 0,
      total_fine_vnd = 0,
      fine_override = true,
      fine_override_reason = v_eff_reason
    WHERE session_id = v_session.id
      AND upper(btrim(mssv)) = upper(v_mssv)
    RETURNING * INTO v_att;
  ELSE
    UPDATE public.attendance
    SET
      total_fine_vnd = v_fine,
      late_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(late_fine_vnd, 0), v_fine) END,
      early_leave_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(early_leave_fine_vnd, 0), v_fine) END,
      absent_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(absent_fine_vnd, 0), v_fine) END,
      fine_override = true,
      fine_override_reason = v_eff_reason
    WHERE session_id = v_session.id
      AND upper(btrim(mssv)) = upper(v_mssv)
    RETURNING * INTO v_att;
  END IF;

  IF NOT FOUND THEN
    SELECT coalesce(st.name, v_mssv) INTO v_name
    FROM public.students st
    WHERE upper(btrim(st.mssv)) = upper(v_mssv)
    LIMIT 1;
    v_name := coalesce(v_name, v_mssv);

    INSERT INTO public.attendance (
      session_id, mssv, full_name, status, category, note,
      late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd,
      absent_fine_vnd, total_fine_vnd, fine_override, fine_override_reason
    ) VALUES (
      v_session.id, v_mssv, v_name,
      CASE WHEN v_mark_excused THEN 'vắng có phép' ELSE 'vắng không phép' END,
      CASE WHEN v_mark_excused THEN 'Xin nghỉ' ELSE 'Xưởng' END,
      CASE WHEN v_mark_excused THEN v_eff_reason ELSE '' END,
      0, 0, false, 0,
      v_fine, v_fine, true, v_eff_reason
    )
    ON CONFLICT (session_id, mssv) DO UPDATE SET
      status = CASE WHEN v_mark_excused THEN 'vắng có phép' ELSE public.attendance.status END,
      category = CASE
        WHEN v_mark_excused THEN CASE WHEN coalesce(public.attendance.category, '') IN ('Học trường', 'Lịch ngoài') THEN public.attendance.category ELSE 'Xin nghỉ' END
        ELSE public.attendance.category
      END,
      note = CASE WHEN v_mark_excused AND coalesce(btrim(public.attendance.note), '') = '' THEN v_eff_reason ELSE public.attendance.note END,
      late_minutes = CASE WHEN v_mark_excused THEN 0 ELSE public.attendance.late_minutes END,
      late_fine_vnd = CASE WHEN v_mark_excused THEN 0 ELSE public.attendance.late_fine_vnd END,
      early_leave = CASE WHEN v_mark_excused THEN false ELSE public.attendance.early_leave END,
      early_leave_fine_vnd = CASE WHEN v_mark_excused THEN 0 ELSE public.attendance.early_leave_fine_vnd END,
      total_fine_vnd = EXCLUDED.total_fine_vnd,
      absent_fine_vnd = EXCLUDED.absent_fine_vnd,
      fine_override = true,
      fine_override_reason = EXCLUDED.fine_override_reason
    RETURNING * INTO v_att;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'message', CASE
      WHEN v_mark_excused THEN 'Đã chuyển sang Vắng có phép (0đ).'
      ELSE 'Đã cập nhật tiền phạt thành ' || v_fine || 'đ.'
    END,
    'mssv', v_att.mssv,
    'status', v_att.status,
    'category', v_att.category,
    'note', v_att.note,
    'late_minutes', v_att.late_minutes,
    'early_leave', v_att.early_leave,
    'total_fine_vnd', v_att.total_fine_vnd,
    'late_fine_vnd', v_att.late_fine_vnd,
    'early_leave_fine_vnd', v_att.early_leave_fine_vnd,
    'absent_fine_vnd', v_att.absent_fine_vnd,
    'fine_override', v_att.fine_override,
    'fine_override_reason', v_att.fine_override_reason
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.admin_set_attendance_fine(text, text, integer, text, boolean) TO authenticated;

COMMIT;
