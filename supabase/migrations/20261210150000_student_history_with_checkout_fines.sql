-- Migration: 20261210150000_student_history_with_checkout_fines.sql
-- Mô tả: Mở rộng get_my_attendance_history(p_mssv) trả thêm checked_out_at, late_minutes,
--        early_leave, total_fine_vnd để Cổng Sinh viên hiển thị rõ Checkout & tiền phạt.

begin;

create or replace function public.get_my_attendance_history(p_mssv text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_uid uuid := auth.uid();
  v_my_mssv text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'message', 'Chưa đăng nhập.');
  end if;

  select btrim(mssv) into v_my_mssv from public.profiles where user_id = v_uid;
  if v_my_mssv is null or upper(v_my_mssv) <> upper(btrim(coalesce(p_mssv, ''))) then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền xem lịch sử của người khác.');
  end if;

  return jsonb_build_object('ok', true, 'records', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'session_name', s.session_name,
      'started_at', s.started_at,
      'status', a.status,
      'category', a.category,
      'note', a.note,
      'checked_at', a.created_at,
      'checked_out_at', a.checked_out_at,
      'late_minutes', coalesce(a.late_minutes, 0),
      'early_leave', coalesce(a.early_leave, false),
      'total_fine_vnd', coalesce(a.total_fine_vnd, 0)
    ) order by a.created_at desc), '[]'::jsonb)
    from public.attendance a
    join public.sessions s on s.id = a.session_id
    where upper(btrim(a.mssv)) = upper(v_my_mssv)
  ));
end;
$function$;

revoke all on function public.get_my_attendance_history(text) from public, anon;
grant execute on function public.get_my_attendance_history(text) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
