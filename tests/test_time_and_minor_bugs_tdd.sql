-- ============================================================================
-- TDD DB Test (ROLLBACK-only): TASK-076 — Reopen, Checkout Note & Server Time
-- Tests:
--   [T1] public.get_server_time() returns timestamptz close to now()
--   [T2] admin_reopen_session() clears stale early_leave (+50k) & note garbage
--        for unchecked-out students AND restores scheduled_sessions.status='opened'
--   [T3] submit_attendance() checkout strips 'Về sớm / không checkout (+50.000đ)'
--        garbage from note while preserving prior note content
-- ============================================================================

begin;

do $$
declare
  v_admin_uid uuid;
  v_student_uid uuid;
  v_student_mssv text;
  v_sched_id uuid;
  v_sid uuid;
  v_now timestamptz := now();
  v_server_time timestamptz;
  v_res jsonb;
  v_att record;
  v_sched_status text;
  v_token text := 'tdd-reopen-token-123456';
begin
  -- [T1] get_server_time()
  v_server_time := public.get_server_time();
  if v_server_time is null or abs(extract(epoch from (v_server_time - v_now))) > 5 then
    raise exception '[T1 FAIL] get_server_time() returned invalid value: %', v_server_time;
  end if;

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
  limit 1;

  if v_admin_uid is null or v_student_uid is null then
    raise exception 'Test setup failed: missing admin or student';
  end if;

  -- Switch to admin
  perform set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  -- Create a synthetic closed session with stale early_leave=true & scheduled_sessions='closed'
  insert into public.sessions(
    session_name, is_open, duration_min, warn_before_min, started_at,
    qr_token, qr_born_at, is_auto, shift_code, shift_date,
    shift_start_at, checkout_start_at, checkout_end_at, phase
  ) values (
    'TDD Reopen Test', false, 240, 30, v_now - interval '20 minutes',
    v_token, v_now - interval '20 minutes', true, 'evening', (v_now at time zone 'Asia/Ho_Chi_Minh')::date,
    v_now - interval '10 minutes', v_now + interval '2 hours', v_now + interval '3 hours', 'checkin'
  ) returning id into v_sid;

  insert into public.scheduled_sessions(
    session_name, shift_code, open_at, shift_start_at, checkout_start_at, close_at, status, opened_session_id
  ) values (
    'TDD Reopen Test', 'evening', v_now - interval '20 minutes', v_now - interval '10 minutes',
    v_now + interval '2 hours', v_now + interval '3 hours', 'closed', v_sid
  ) returning id into v_sched_id;

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  ) values (
    v_sid, v_student_mssv, 'TDD Student', 'đi muộn', 'Cơ khí',
    'Trùng lịch: Test · Về sớm / không checkout (+50.000đ)',
    5, 5000, true, 50000, 0, 55000
  );

  -- [T2] Reopen session -> must clear early_leave +50k, keep late 5k, strip note garbage, restore scheduled_sessions='opened'
  v_res := public.admin_reopen_session(v_sid::text);
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception '[T2 FAIL] admin_reopen_session failed: %', v_res;
  end if;

  select * into v_att from public.attendance where session_id = v_sid and mssv = v_student_mssv;
  if v_att.early_leave <> false
     or coalesce(v_att.early_leave_fine_vnd, -1) <> 0
     or coalesce(v_att.total_fine_vnd, -1) <> 5000
     or position('không checkout' in lower(coalesce(v_att.note, ''))) > 0 then
    raise exception '[T2 FAIL] reopen did not clear stale early_leave/note: early_leave=%, fine=%, total=%, note=%',
      v_att.early_leave, v_att.early_leave_fine_vnd, v_att.total_fine_vnd, v_att.note;
  end if;

  select status into v_sched_status from public.scheduled_sessions where id = v_sched_id;
  if v_sched_status <> 'opened' then
    raise exception '[T2 FAIL] scheduled_sessions.status expected opened, got %', v_sched_status;
  end if;

  -- [T3] Checkout via submit_attendance must strip stale early_leave note garbage if present
  update public.attendance
  set note = 'Trùng lịch: Test · Về sớm / không checkout (+50.000đ)',
      early_leave = true,
      early_leave_fine_vnd = 50000,
      total_fine_vnd = 55000
  where session_id = v_sid and mssv = v_student_mssv;

  update public.sessions
  set phase = 'checkout', qr_token = v_token, qr_born_at = v_now
  where id = v_sid;

  perform set_config('request.jwt.claim.sub', v_student_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  update public.profiles set locked_device_id = 'tdd-dev-reopen-01' where user_id = v_student_uid;

  v_res := public.submit_attendance(v_sid::text, v_token, v_student_mssv, 'Checkout', '', 'tdd-dev-reopen-01');
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception '[T3 FAIL] submit_attendance checkout failed: %', v_res;
  end if;

  select * into v_att from public.attendance where session_id = v_sid and mssv = v_student_mssv;
  if v_att.checked_out_at is null
     or v_att.early_leave <> false
     or coalesce(v_att.total_fine_vnd, -1) <> 5000
     or position('không checkout' in lower(coalesce(v_att.note, ''))) > 0
     or position('checkout' in lower(coalesce(v_att.note, ''))) = 0 then
    raise exception '[T3 FAIL] checkout did not clean early_leave note properly: note=%, total=%',
      v_att.note, v_att.total_fine_vnd;
  end if;

  raise notice 'ALL TASK-076 DB TIME & REOPEN TDD ASSERTIONS PASSED (T1-T3)';
end $$;

rollback;
