-- Migration: 20261218082000_upsert_note_and_fine_for_unmarked.sql
-- Description:
--   Cho phep Admin sua ghi chu va tien phat cho ca sinh vien chua co dong diem danh ("Chua diem danh")
--   bang cach tu dong UPSERT dong attendance (neu phien dang mo & chi sua ghi chu thi giu 0d de khong nhay phat 100k som).

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_update_attendance_note(
  p_session_id text,
  p_mssv text,
  p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare
  v_session public.sessions%rowtype;
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_note text := left(btrim(coalesce(p_note, '')), 500);
  v_name text;
  v_att public.attendance%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;

  if nullif(btrim(coalesce(p_session_id, '')), '') is null or v_mssv = '' then
    return jsonb_build_object('ok', false, 'message', 'Thiếu phiên điểm danh hoặc MSSV.');
  end if;

  select * into v_session
  from public.sessions s
  where s.id::text = btrim(p_session_id);

  if not found then
    return jsonb_build_object('ok', false, 'message', 'Không tìm thấy phiên điểm danh.');
  end if;

  update public.attendance
  set note = v_note
  where session_id = v_session.id and upper(btrim(mssv)) = upper(v_mssv)
  returning * into v_att;

  if not found then
    select coalesce(st.name, v_mssv) into v_name
    from public.students st
    where upper(btrim(st.mssv)) = upper(v_mssv)
    limit 1;
    v_name := coalesce(v_name, v_mssv);

    insert into public.attendance (
      session_id, mssv, full_name, status, category, note,
      late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd,
      absent_fine_vnd, total_fine_vnd, fine_override, fine_override_reason
    ) values (
      v_session.id, v_mssv, v_name, 'vắng không phép', 'Xưởng', v_note,
      0, 0, false, 0,
      case when v_session.is_open then 0 else 100000 end,
      case when v_session.is_open then 0 else 100000 end,
      case when v_session.is_open then true else false end,
      ''
    )
    on conflict (session_id, mssv) do update set note = excluded.note
    returning * into v_att;
  end if;

  return jsonb_build_object(
    'ok', true,
    'note', v_att.note,
    'status', v_att.status,
    'category', v_att.category,
    'absent_fine_vnd', v_att.absent_fine_vnd,
    'total_fine_vnd', v_att.total_fine_vnd,
    'fine_override', v_att.fine_override,
    'fine_override_reason', v_att.fine_override_reason
  );
exception when others then
  return jsonb_build_object('ok', false, 'message', sqlerrm);
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_attendance_fine(
  p_session_id text,
  p_mssv text,
  p_total_fine_vnd integer,
  p_reason text DEFAULT ''::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
DECLARE
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_fine integer := coalesce(p_total_fine_vnd, 0);
  v_reason text := left(btrim(coalesce(p_reason, '')), 200);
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

  UPDATE public.attendance
  SET
    total_fine_vnd = v_fine,
    late_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(late_fine_vnd, 0), v_fine) END,
    early_leave_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(early_leave_fine_vnd, 0), v_fine) END,
    absent_fine_vnd = CASE WHEN v_fine = 0 THEN 0 ELSE LEAST(coalesce(absent_fine_vnd, 0), v_fine) END,
    fine_override = true,
    fine_override_reason = v_reason
  WHERE session_id = v_session.id
    AND upper(btrim(mssv)) = upper(v_mssv)
  RETURNING * INTO v_att;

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
      v_session.id, v_mssv, v_name, 'vắng không phép', 'Xưởng', '',
      0, 0, false, 0,
      v_fine, v_fine, true, v_reason
    )
    ON CONFLICT (session_id, mssv) DO UPDATE SET
      total_fine_vnd = EXCLUDED.total_fine_vnd,
      absent_fine_vnd = EXCLUDED.absent_fine_vnd,
      fine_override = true,
      fine_override_reason = EXCLUDED.fine_override_reason
    RETURNING * INTO v_att;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Đã cập nhật tiền phạt thành ' || v_fine || 'đ.',
    'mssv', v_att.mssv,
    'status', v_att.status,
    'category', v_att.category,
    'note', v_att.note,
    'total_fine_vnd', v_att.total_fine_vnd,
    'late_fine_vnd', v_att.late_fine_vnd,
    'early_leave_fine_vnd', v_att.early_leave_fine_vnd,
    'absent_fine_vnd', v_att.absent_fine_vnd,
    'fine_override', v_att.fine_override,
    'fine_override_reason', v_att.fine_override_reason
  );
END;
$function$;

COMMIT;
