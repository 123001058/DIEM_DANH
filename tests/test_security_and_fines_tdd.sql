-- TDD Reproducer Suite for TASK-075: Security Hardening, Batch Fines & Cross-Shift Excuse
-- Wrapped in BEGIN; ... ROLLBACK; so zero test data persists on Supabase Cloud.
begin;

do $tdd$
declare
  v_admin_uid uuid;
  v_student_uid uuid;
  v_student_mssv text;
  v_sid uuid;
  v_res jsonb;
  v_att record;
  v_leave_status text;
  v_today_vn date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  -- Setup admin & non-admin student from existing data inside rolled-back tx
  select p.user_id into v_admin_uid
  from public.profiles p
  join public.admin_mssv a on a.mssv = p.mssv
  where p.user_id is not null
  limit 1;

  select p.user_id, p.mssv into v_student_uid, v_student_mssv
  from public.profiles p
  join public.students st on st.mssv = p.mssv
  where p.user_id is not null
    and coalesce(st.is_active, true) = true
    and not exists (select 1 from public.admin_mssv a where a.mssv = p.mssv)
    and not exists (select 1 from public.team_groups tg where tg.leader_mssv = p.mssv)
  limit 1;

  if v_admin_uid is null or v_student_uid is null then
    raise exception 'TEST_SETUP: Missing admin or non-leader student profile';
  end if;

  -- =========================================================================
  -- 1. finalize_session_penalties must NOT be executable by anon or authenticated
  -- =========================================================================
  if has_function_privilege('anon', 'public.finalize_session_penalties(uuid)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.finalize_session_penalties(uuid)', 'EXECUTE') then
    raise exception 'FAIL [C1]: finalize_session_penalties(uuid) is still executable by anon/authenticated!';
  end if;

  -- =========================================================================
  -- 2. save_captain_adjustment must reject anon (v_uid IS NULL) & regular student,
  --    and member_performance_evaluations RLS must not allow auth.role() = authenticated writes
  -- =========================================================================
  if has_function_privilege('anon', 'public.save_captain_adjustment(text,text,numeric,text,date,date)', 'EXECUTE') then
    raise exception 'FAIL [C2a]: save_captain_adjustment is still executable by anon!';
  end if;

  perform set_config('request.jwt.claims', '{}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  v_res := public.save_captain_adjustment(v_student_mssv, 'tdd-2026-12', 99, 'anon hack', null, null);
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL [C2b]: anon was allowed to call save_captain_adjustment: %', v_res;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_student_uid::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_student_uid::text, true);
  v_res := public.save_captain_adjustment(v_student_mssv, 'tdd-2026-12', 99, 'student self hack', null, null);
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL [C2c]: regular student was allowed to call save_captain_adjustment: %', v_res;
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'member_performance_evaluations'
      and cmd in ('INSERT', 'UPDATE', 'DELETE')
      and (coalesce(qual, '') ilike '%auth.role()%' or coalesce(with_check, '') ilike '%auth.role()%')
  ) then
    raise exception 'FAIL [C2d]: member_performance_evaluations still has overly permissive auth.role() write policy!';
  end if;

  -- =========================================================================
  -- 3. Legacy submit_attendance_authenticated must NOT be executable by anon/authenticated
  -- =========================================================================
  if exists (
    select 1 from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname = 'submit_attendance_authenticated'
      and (
        has_function_privilege('anon', oid, 'EXECUTE')
        or has_function_privilege('authenticated', oid, 'EXECUTE')
      )
  ) then
    raise exception 'FAIL [C3]: legacy submit_attendance_authenticated is still executable by anon/authenticated!';
  end if;

  -- =========================================================================
  -- 4. Student INSERT into leave_requests with status='approved' must be forced to 'pending' or blocked
  -- =========================================================================
  perform set_config('request.jwt.claims', json_build_object('sub', v_student_uid::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_student_uid::text, true);

  insert into public.leave_requests(mssv, requested_by, leave_date, leave_period, leave_type, reason, status)
  values (v_student_mssv, v_student_uid, v_today_vn + 1, 'morning', 'full_session', 'TDD self-approve attempt', 'approved')
  returning status into v_leave_status;

  if v_leave_status <> 'pending' then
    raise exception 'FAIL [C4]: student was able to insert leave_request with status=% instead of pending!', v_leave_status;
  end if;

  -- =========================================================================
  -- 5. admin_batch_set_status must reset fines to 0 for 'có mặt' & set 100000 for 'vắng không phép'
  -- =========================================================================
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_uid::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_admin_uid::text, true);

  insert into public.sessions(session_name, is_open, duration_min, warn_before_min, started_at, qr_token, qr_born_at, phase)
  values (
    'TDD Batch Fines Session', true, 120, 30, now(),
    replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), now(), 'checkin'
  )
  returning id into v_sid;

  perform public.admin_batch_set_status(v_sid::text, array[v_student_mssv], 'vắng không phép', 'TDD mark absent');
  select * into v_att from public.attendance where session_id = v_sid and mssv = v_student_mssv;
  if coalesce(v_att.absent_fine_vnd, 0) <> 100000 or coalesce(v_att.total_fine_vnd, 0) <> 100000 then
    raise exception 'FAIL [H6a]: admin_batch_set_status(vắng không phép) did not set 100k fine: %', row_to_json(v_att);
  end if;

  perform public.admin_batch_set_status(v_sid::text, array[v_student_mssv], 'có mặt', 'TDD mark present');
  select * into v_att from public.attendance where session_id = v_sid and mssv = v_student_mssv;
  if coalesce(v_att.absent_fine_vnd, 0) <> 0 or coalesce(v_att.total_fine_vnd, 0) <> 0 then
    raise exception 'FAIL [H6b]: admin_batch_set_status(có mặt) left stale fine on present student: %', row_to_json(v_att);
  end if;

  -- =========================================================================
  -- 6. finalize_session_penalties must NOT cross-excuse Morning shift with an Afternoon leave
  -- =========================================================================
  delete from public.student_schedules where mssv = v_student_mssv;
  delete from public.student_external_schedules where mssv = v_student_mssv;
  delete from public.leave_requests where mssv = v_student_mssv and leave_date = v_today_vn + 2;
  insert into public.leave_requests(mssv, requested_by, leave_date, leave_period, leave_type, reason, status)
  values (v_student_mssv, v_admin_uid, v_today_vn + 2, 'afternoon', 'full_session', 'TDD afternoon only leave', 'approved');

  insert into public.sessions(
    session_name, is_open, duration_min, warn_before_min,
    started_at, shift_start_at, checkout_start_at, checkout_end_at,
    qr_token, qr_born_at, phase, is_auto, shift_code, shift_date
  )
  values (
    'TDD Morning Shift', true, 330, 30,
    ((v_today_vn + 2)::text || ' 07:45:00+07')::timestamptz,
    ((v_today_vn + 2)::text || ' 08:00:00+07')::timestamptz,
    ((v_today_vn + 2)::text || ' 11:00:00+07')::timestamptz,
    ((v_today_vn + 2)::text || ' 13:15:00+07')::timestamptz,
    replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    now(), 'checkout', true, 'morning', v_today_vn + 2
  )
  returning id into v_sid;

  perform public.finalize_session_penalties(v_sid);
  select * into v_att from public.attendance where session_id = v_sid and mssv = v_student_mssv;
  if v_att.status <> 'vắng không phép' or coalesce(v_att.total_fine_vnd, 0) <> 100000 then
    raise exception 'FAIL [H4]: Afternoon leave cross-excused Morning shift! Got: %', row_to_json(v_att);
  end if;
end;
$tdd$;

select 'PASS: All TASK-075 DB security & fines TDD checks passed!' as result;
rollback;
