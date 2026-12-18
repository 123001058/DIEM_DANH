-- Migration: 20261218082500_note_excused_flag.sql
-- Description:
--   Bo sung tham so tuy chon p_mark_excused cho admin_update_attendance_note.
--   Khi Admin danh dau Vang co phep (hoac ghi chu co chu "co phep") cho SV chua quet / vang khong phep,
--   tu dong luu status = 'vang co phep', category = 'Xin nghi', 0d (khong ghi de SV da 'co mat'/'di muon').

BEGIN;

DROP FUNCTION IF EXISTS public.admin_update_attendance_note(text, text, text);

CREATE OR REPLACE FUNCTION public.admin_update_attendance_note(
  p_session_id text,
  p_mssv text,
  p_note text,
  p_mark_excused boolean DEFAULT false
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
  v_excused boolean := coalesce(p_mark_excused, false) or (lower(v_note) like '%có phép%');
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

  select * into v_att
  from public.attendance
  where session_id = v_session.id and upper(btrim(mssv)) = upper(v_mssv)
  limit 1;

  if found then
    if v_excused and v_att.status not in ('có mặt', 'đi muộn') then
      update public.attendance
      set note = v_note,
          status = 'vắng có phép',
          category = case when coalesce(category, '') in ('Học trường', 'Lịch ngoài') then category else 'Xin nghỉ' end,
          absent_fine_vnd = 0,
          total_fine_vnd = 0,
          fine_override = false,
          fine_override_reason = ''
      where id = v_att.id
      returning * into v_att;
    else
      update public.attendance
      set note = v_note
      where id = v_att.id
      returning * into v_att;
    end if;
  else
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
      v_session.id, v_mssv, v_name,
      case when v_excused then 'vắng có phép' else 'vắng không phép' end,
      case when v_excused then 'Xin nghỉ' else 'Xưởng' end,
      v_note,
      0, 0, false, 0,
      case when v_excused or v_session.is_open then 0 else 100000 end,
      case when v_excused or v_session.is_open then 0 else 100000 end,
      case when (not v_excused) and v_session.is_open then true else false end,
      ''
    )
    on conflict (session_id, mssv) do update set
      note = excluded.note,
      status = case when public.attendance.status in ('có mặt', 'đi muộn') then public.attendance.status else excluded.status end,
      category = case when public.attendance.status in ('có mặt', 'đi muộn') then public.attendance.category else excluded.category end,
      absent_fine_vnd = case when public.attendance.status in ('có mặt', 'đi muộn') then public.attendance.absent_fine_vnd else excluded.absent_fine_vnd end,
      total_fine_vnd = case when public.attendance.status in ('có mặt', 'đi muộn') then public.attendance.total_fine_vnd else excluded.total_fine_vnd end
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

GRANT EXECUTE ON FUNCTION public.admin_update_attendance_note(text, text, text, boolean) TO authenticated;

COMMIT;
