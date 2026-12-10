-- Migration: 20261210160000_security_hardening_and_fines_fix.sql
-- Mô tả (TASK-075):
--   1. [C1] Thu hồi quyền EXECUTE trực tiếp của finalize_session_penalties(uuid) khỏi public/anon/authenticated
--      & sửa [H4] miễn phạt chéo ca (dùng shift_dur_min = checkout_start_at - shift_start_at thay vì duration_min gồm Checkout).
--   2. [C2] Siết RLS bảng member_performance_evaluations và RPC save_captain_adjustment (chặn anon & SV thường).
--   3. [C3] Thu hồi quyền EXECUTE của RPC cũ submit_attendance_authenticated khỏi public/anon/authenticated.
--   4. [C4] Chặn sinh viên tự duyệt đơn xin nghỉ lúc INSERT vào leave_requests (ép status='pending').
--   5. [H6] Sửa admin_batch_set_status đồng bộ tiền phạt chuẩn (có mặt = 0đ, vắng K.phép = 100.000đ).
--   6. [M5] Bổ sung SET search_path & REVOKE anon cho admin_complete_reset_request(uuid).

begin;

-- =====================================================================
-- 1. finalize_session_penalties: sửa miễn phạt chéo ca + thu hồi ACL
-- =====================================================================
create or replace function public.finalize_session_penalties(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_session public.sessions%rowtype;
  v_shift_start timestamptz;
  v_shift_end timestamptz;
  v_shift_dur_min integer;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return;
  end if;

  v_shift_start := coalesce(v_session.shift_start_at, v_session.started_at);
  if v_session.shift_start_at is not null
     and v_session.checkout_start_at is not null
     and v_session.checkout_start_at > v_session.shift_start_at then
    v_shift_dur_min := greatest(1, ceil(extract(epoch from (v_session.checkout_start_at - v_session.shift_start_at)) / 60.0)::int);
    v_shift_end := v_session.checkout_start_at;
  else
    v_shift_dur_min := greatest(1, coalesce(v_session.duration_min, 180));
    v_shift_end := v_shift_start + (v_shift_dur_min * interval '1 minute');
  end if;

  -- 1a. Ghi nhận vắng có phép cho SV có đơn xin nghỉ ĐÃ DUYỆT phủ đúng khung ca
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Xin nghỉ',
    coalesce((
      select string_agg(r.reason, '; ') from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, v_shift_start, v_shift_dur_min)
    ), 'Nghỉ phép (đã duyệt)'),
    0, 0, false, 0, 0, 0
  from public.students st
  where coalesce(st.is_active, true) = true
    and not exists (
      select 1 from public.attendance a
      where a.session_id = p_session_id and a.mssv = st.mssv
    )
    and exists (
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, v_shift_start, v_shift_dur_min)
    )
  on conflict (session_id, mssv) do nothing;

  -- 1b. Ghi nhận vắng có phép cho SV trùng lịch học trường ME (bỏ qua báo nghỉ tinh_trang in (1, 2))
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select distinct on (st.mssv)
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Học trường',
    (case when coalesce(sch.tinh_trang, 0) = 6 then 'Lịch thi: ' else 'Lịch học: ' end)
      || sch.subject_name || coalesce(' (' || sch.room_name || ')', ''),
    0, 0, false, 0, 0, 0
  from public.students st
  join public.student_schedules sch on sch.mssv = st.mssv
  where coalesce(st.is_active, true) = true
    and sch.start_time < v_shift_end
    and sch.end_time > v_shift_start
    and coalesce(sch.tinh_trang, 0) not in (1, 2)
    and not exists (
      select 1 from public.attendance a
      where a.session_id = p_session_id and a.mssv = st.mssv
    )
  order by st.mssv, sch.start_time asc
  on conflict (session_id, mssv) do nothing;

  -- 1c. Ghi nhận vắng có phép cho SV trùng lịch ngoài
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select distinct on (st.mssv)
    p_session_id,
    st.mssv,
    st.name,
    'vắng có phép',
    'Lịch ngoài',
    'Lịch ngoài: ' || ext.subject_name || coalesce(' (' || ext.room_name || ')', ''),
    0, 0, false, 0, 0, 0
  from public.students st
  join public.student_external_schedules ext on ext.mssv = st.mssv
  where coalesce(st.is_active, true) = true
    and public.external_schedule_covers_session(
      ext.start_date, ext.end_date, ext.days_of_week, ext.start_time, ext.end_time,
      v_shift_start, v_shift_dur_min
    )
    and not exists (
      select 1 from public.attendance a
      where a.session_id = p_session_id and a.mssv = st.mssv
    )
  order by st.mssv, ext.start_time asc
  on conflict (session_id, mssv) do nothing;

  -- 1d. Các SV active còn lại chưa có bản ghi -> vắng không phép (phạt 100.000đ)
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select
    p_session_id,
    st.mssv,
    st.name,
    'vắng không phép',
    'Xưởng',
    'Vắng không phép (phạt 100.000đ)',
    0, 0, false, 0, 100000, 100000
  from public.students st
  where coalesce(st.is_active, true) = true
    and not exists (
      select 1 from public.attendance a
      where a.session_id = p_session_id and a.mssv = st.mssv
    )
  on conflict (session_id, mssv) do nothing;

  -- 2. Chốt phạt về sớm 50.000đ cho SV có mặt/đi muộn nhưng KHÔNG quét Checkout (nếu phiên có checkout_start_at)
  if v_session.checkout_start_at is not null then
    update public.attendance
    set early_leave = true,
        early_leave_fine_vnd = 50000,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0) + 50000)
    where session_id = p_session_id
      and status in ('có mặt', 'đi muộn')
      and checked_out_at is null;
  end if;

  -- 3. Chuẩn hóa tiền phạt cho các bản ghi vắng không phép / vắng có phép
  update public.attendance
  set absent_fine_vnd = 100000,
      late_fine_vnd = 0,
      early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = 100000
  where session_id = p_session_id
    and status = 'vắng không phép'
    and (coalesce(absent_fine_vnd, 0) <> 100000 or coalesce(total_fine_vnd, 0) <> 100000);

  update public.attendance
  set absent_fine_vnd = 0,
      late_minutes = 0,
      late_fine_vnd = 0,
      early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = 0
  where session_id = p_session_id
    and status = 'vắng có phép'
    and coalesce(total_fine_vnd, 0) <> 0;

  update public.sessions
  set is_open = false
  where id = p_session_id;
end;
$function$;

revoke all on function public.finalize_session_penalties(uuid) from public, anon, authenticated;
grant execute on function public.finalize_session_penalties(uuid) to service_role;

-- =====================================================================
-- 2. Siết RLS bảng member_performance_evaluations & RPC save_captain_adjustment
-- =====================================================================
drop policy if exists "member_perf_eval_select_policy" on public.member_performance_evaluations;
create policy "member_perf_eval_select_policy"
  on public.member_performance_evaluations for select
  to authenticated
  using (
    public.is_admin()
    or mssv = (select p.mssv from public.profiles p where p.user_id = auth.uid() limit 1)
    or exists (
      select 1
      from public.team_groups tg
      join public.team_group_members tgm on tgm.team_id = tg.id
      join public.profiles p on p.user_id = auth.uid()
      where tg.leader_mssv = p.mssv and tgm.mssv = member_performance_evaluations.mssv
    )
  );

drop policy if exists "member_perf_eval_insert_policy" on public.member_performance_evaluations;
create policy "member_perf_eval_insert_policy"
  on public.member_performance_evaluations for insert
  to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.team_groups tg
      join public.team_group_members tgm on tgm.team_id = tg.id
      join public.profiles p on p.user_id = auth.uid()
      where tg.leader_mssv = p.mssv and tgm.mssv = member_performance_evaluations.mssv
    )
  );

drop policy if exists "member_perf_eval_update_policy" on public.member_performance_evaluations;
create policy "member_perf_eval_update_policy"
  on public.member_performance_evaluations for update
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.team_groups tg
      join public.team_group_members tgm on tgm.team_id = tg.id
      join public.profiles p on p.user_id = auth.uid()
      where tg.leader_mssv = p.mssv and tgm.mssv = member_performance_evaluations.mssv
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.team_groups tg
      join public.team_group_members tgm on tgm.team_id = tg.id
      join public.profiles p on p.user_id = auth.uid()
      where tg.leader_mssv = p.mssv and tgm.mssv = member_performance_evaluations.mssv
    )
  );

drop policy if exists "member_perf_eval_delete_policy" on public.member_performance_evaluations;
create policy "member_perf_eval_delete_policy"
  on public.member_performance_evaluations for delete
  to authenticated
  using (public.is_admin());

create or replace function public.save_captain_adjustment(
  p_mssv text,
  p_period_key text default 'default'::text,
  p_adjustment numeric default 0,
  p_notes text default ''::text,
  p_period_from date default null::date,
  p_period_to date default null::date
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_uid uuid := auth.uid();
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_period_key text := coalesce(nullif(btrim(p_period_key), ''), 'default');
  v_adjustment numeric := coalesce(p_adjustment, 0);
  v_notes text := coalesce(p_notes, '');
  v_adjusted_by text;
  v_result public.member_performance_evaluations%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', 'Chưa đăng nhập.');
  end if;

  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', 'MSSV không được để trống.');
  end if;

  if not (
    public.is_admin()
    or exists (
      select 1
      from public.team_groups tg
      join public.team_group_members tgm on tgm.team_id = tg.id
      join public.profiles p on p.user_id = v_uid
      where tg.leader_mssv = p.mssv and tgm.mssv = v_mssv
    )
  ) then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', 'Không có quyền thực hiện điều chỉnh điểm.');
  end if;

  select coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.mssv), ''), 'Đội trưởng')
    into v_adjusted_by
  from public.profiles p
  where p.user_id = v_uid;

  if v_adjusted_by is null or v_adjusted_by = '' then
    v_adjusted_by := 'Đội trưởng';
  end if;

  if not exists (select 1 from public.students where mssv = v_mssv) then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', 'Không tìm thấy sinh viên có MSSV: ' || v_mssv);
  end if;

  insert into public.member_performance_evaluations (
    mssv, period_key, period_from, period_to,
    captain_adjustment, notes, adjusted_by, created_at, updated_at
  )
  values (
    v_mssv, v_period_key, p_period_from, p_period_to,
    v_adjustment, v_notes, v_adjusted_by, now(), now()
  )
  on conflict (mssv, period_key)
  do update set
    period_from = coalesce(excluded.period_from, public.member_performance_evaluations.period_from),
    period_to = coalesce(excluded.period_to, public.member_performance_evaluations.period_to),
    captain_adjustment = excluded.captain_adjustment,
    notes = excluded.notes,
    adjusted_by = excluded.adjusted_by,
    updated_at = now()
  returning * into v_result;

  return jsonb_build_object('ok', true, 'status', 'ok', 'data', to_jsonb(v_result));
exception
  when foreign_key_violation then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', 'MSSV không tồn tại trong danh sách sinh viên.');
  when others then
    return jsonb_build_object('ok', false, 'status', 'error', 'message', sqlerrm);
end;
$function$;

revoke all on function public.save_captain_adjustment(text, text, numeric, text, date, date) from public, anon;
grant execute on function public.save_captain_adjustment(text, text, numeric, text, date, date) to authenticated, service_role;

-- =====================================================================
-- 3. Thu hồi quyền EXECUTE của RPC cũ submit_attendance_authenticated
-- =====================================================================
do $revoke_legacy$
declare
  v_sig text;
begin
  for v_sig in
    select oid::regprocedure::text
    from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname = 'submit_attendance_authenticated'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_sig);
  end loop;
end;
$revoke_legacy$;

-- =====================================================================
-- 4. Chặn SV tự duyệt đơn xin nghỉ lúc INSERT vào leave_requests
-- =====================================================================
drop policy if exists "leave_requests_submit" on public.leave_requests;
create policy "leave_requests_submit"
  on public.leave_requests for insert
  to authenticated
  with check (
    requested_by = auth.uid()
    and status = 'pending'
    and mssv = (select p.mssv from public.profiles p where p.user_id = auth.uid() limit 1)
  );

create or replace function public.capture_leave_request_changes()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $function$
declare
  v_session_start timestamptz;
  v_session_duration int;
  v_uid uuid := auth.uid();
begin
  if new.leave_type <> 'full_session' then
    select started_at, duration_min into v_session_start, v_session_duration
    from public.sessions where id = new.session_id;
    if not found or new.starts_at < v_session_start
       or (v_session_duration is not null and new.ends_at > v_session_start + (v_session_duration * interval '1 minute')) then
      raise exception 'Khoảng giờ phải nằm trong phiên điểm danh đã chọn.';
    end if;
  end if;

  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.status := 'pending';
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
    return new;
  end if;

  new.updated_at := now();
  if new.status in ('approved', 'rejected') and old.status is distinct from new.status then
    if not public.is_admin() then
      raise exception 'Chỉ quản trị viên mới được duyệt hoặc từ chối đơn.';
    end if;
    if new.requested_by = v_uid then
      raise exception 'Bạn không thể tự duyệt đơn xin nghỉ của mình.';
    end if;
    new.reviewed_by := v_uid;
    new.reviewed_at := now();
  end if;

  return new;
end;
$function$;

-- =====================================================================
-- 5. Sửa admin_batch_set_status đồng bộ tiền phạt chuẩn
-- =====================================================================
create or replace function public.admin_batch_set_status(
  p_session_id text,
  p_mssv_list text[],
  p_status text,
  p_reason text default null::text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_sid uuid;
  v_email text := coalesce(auth.jwt()->>'email', 'Admin');
  v_absent_fine int := case when p_status = 'vắng không phép' then 100000 else 0 end;
  v_total_fine int := case when p_status = 'vắng không phép' then 100000 else 0 end;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;
  if p_status not in ('có mặt', 'đi muộn', 'vắng có phép', 'vắng không phép') then
    return jsonb_build_object('ok', false, 'message', 'Trạng thái không hợp lệ.');
  end if;

  select id into v_sid from public.sessions where id::text = btrim(p_session_id);
  if v_sid is null then
    return jsonb_build_object('ok', false, 'message', 'Không tìm thấy phiên.');
  end if;

  insert into public.attendance_audit_logs(
    session_id, mssv, student_name, old_status, new_status, changed_by, reason, changed_at
  )
  select
    v_sid, st.mssv, st.name, coalesce(a.status, 'chưa điểm danh'),
    p_status, v_email, coalesce(p_reason, 'Cập nhật hàng loạt'), now()
  from public.students st
  left join public.attendance a on a.session_id = v_sid and a.mssv = st.mssv
  where st.mssv = any(p_mssv_list);

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select
    v_sid, st.mssv, st.name, p_status, 'Admin Batch', coalesce(p_reason, ''),
    0, 0, false, 0, v_absent_fine, v_total_fine
  from public.students st
  where st.mssv = any(p_mssv_list)
  on conflict (session_id, mssv) do update set
    status = excluded.status,
    late_minutes = case when excluded.status = 'đi muộn' then public.attendance.late_minutes else 0 end,
    late_fine_vnd = case when excluded.status = 'đi muộn' then public.attendance.late_fine_vnd else 0 end,
    early_leave = case when excluded.status in ('có mặt', 'đi muộn') then public.attendance.early_leave else false end,
    early_leave_fine_vnd = case when excluded.status in ('có mặt', 'đi muộn') then public.attendance.early_leave_fine_vnd else 0 end,
    absent_fine_vnd = excluded.absent_fine_vnd,
    total_fine_vnd = case
      when excluded.status = 'vắng không phép' then 100000
      when excluded.status = 'vắng có phép' then 0
      when excluded.status = 'có mặt' then least(100000, coalesce(public.attendance.early_leave_fine_vnd, 0))
      else least(100000, coalesce(public.attendance.late_fine_vnd, 0) + coalesce(public.attendance.early_leave_fine_vnd, 0))
    end;

  return jsonb_build_object('ok', true, 'count', cardinality(p_mssv_list));
end;
$function$;

revoke all on function public.admin_batch_set_status(text, text[], text, text) from public, anon;
grant execute on function public.admin_batch_set_status(text, text[], text, text) to authenticated, service_role;

-- =====================================================================
-- 6. Bổ sung SET search_path & REVOKE anon cho admin_complete_reset_request
-- =====================================================================
create or replace function public.admin_complete_reset_request(p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
begin
  if not public.is_admin() then
    raise exception 'Permission denied (Not Admin)';
  end if;

  update public.password_reset_requests
  set status = 'completed',
      handled_at = now(),
      handled_by = auth.uid()
  where id = p_request_id and status = 'pending';

  return true;
end;
$function$;

revoke all on function public.admin_complete_reset_request(uuid) from public, anon;
grant execute on function public.admin_complete_reset_request(uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
