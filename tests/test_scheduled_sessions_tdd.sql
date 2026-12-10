-- TDD test suite for Scheduled Sessions & Quick Checkout RPCs
-- Wrapped in BEGIN; ... ROLLBACK; so zero test data persists on Supabase Cloud.
begin;

do $test$
declare
  v_admin_uid uuid;
  v_test_mssv text;
  v_now timestamptz := now();
  v_res jsonb;
  v_sched1_id uuid;
  v_sched3_id uuid;
  v_sched_due_id uuid;
  v_sched_phase_id uuid;
  v_open jsonb;
  v_sid uuid;
  v_old_token text;
  v_co_token text;
  v_att record;
  v_sched_row record;
  v_enabled boolean;
begin
  -- 0. Setup test isolation inside rolled-back transaction
  select p.user_id into v_admin_uid
  from public.profiles p
  join public.admin_mssv a on a.mssv = p.mssv
  where p.user_id is not null
  limit 1;

  if v_admin_uid is null then
    raise exception 'TEST_SETUP: No admin user found in public.profiles joined with public.admin_mssv';
  end if;

  select mssv into v_test_mssv
  from public.students
  where coalesce(is_active, true) = true
  limit 1;

  if v_test_mssv is null then
    v_test_mssv := 'TDD999001';
    insert into public.students(mssv, name, is_active) values (v_test_mssv, 'TDD Test Student', true);
  end if;

  -- Close any currently open sessions & clear scheduled_sessions inside this rolled-back tx
  update public.sessions set is_open = false where is_open = true;
  delete from public.scheduled_sessions;

  -- Verify blind auto-session is disabled
  select enabled into v_enabled from public.auto_session_settings where id = true;
  if coalesce(v_enabled, true) <> false then
    raise exception 'FAIL: auto_session_settings.enabled must be false, got %', v_enabled;
  end if;

  -- Verify non-admin call is rejected
  perform set_config('request.jwt.claims', '{}', true);
  perform set_config('request.jwt.claim.sub', '', true);
  v_res := public.admin_list_scheduled_sessions(false);
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL: non-admin was allowed to call admin_list_scheduled_sessions: %', v_res;
  end if;

  v_res := public.admin_update_scheduled_session(
    gen_random_uuid(), 'Hacker Shift', 'custom',
    v_now + interval '2 hours', v_now + interval '2 hours 15 minutes',
    v_now + interval '4 hours', v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false or coalesce(v_res->>'code', '') <> 'FORBIDDEN' then
    raise exception 'FAIL: non-admin was allowed to call admin_update_scheduled_session: %', v_res;
  end if;

  -- Impersonate admin for admin RPC tests
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_uid::text, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  if not public.is_admin() then
    raise exception 'TEST_SETUP: is_admin() returned false for admin uid %', v_admin_uid;
  end if;

  -- =========================================================================
  -- (a) Invalid time order & bad inputs rejected
  -- =========================================================================
  -- open_at > shift_start_at
  v_res := public.admin_create_scheduled_session(
    'TDD Invalid 1', 'custom',
    v_now + interval '3 hours',
    v_now + interval '2 hours',
    v_now + interval '4 hours',
    v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL (a1): open_at > shift_start_at was accepted: %', v_res;
  end if;

  -- shift_start_at >= checkout_start_at
  v_res := public.admin_create_scheduled_session(
    'TDD Invalid 2', 'custom',
    v_now + interval '2 hours',
    v_now + interval '4 hours',
    v_now + interval '4 hours',
    v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL (a2): shift_start_at = checkout_start_at was accepted: %', v_res;
  end if;

  -- checkout_start_at >= close_at
  v_res := public.admin_create_scheduled_session(
    'TDD Invalid 3', 'custom',
    v_now + interval '2 hours',
    v_now + interval '2 hours 15 minutes',
    v_now + interval '5 hours',
    v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL (a3): checkout_start_at = close_at was accepted: %', v_res;
  end if;

  -- empty name
  v_res := public.admin_create_scheduled_session(
    '   ', 'custom',
    v_now + interval '2 hours',
    v_now + interval '2 hours 15 minutes',
    v_now + interval '4 hours',
    v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL (a4): empty session_name was accepted: %', v_res;
  end if;

  -- close_at <= now()
  v_res := public.admin_create_scheduled_session(
    'TDD Past Close', 'custom',
    v_now - interval '3 hours',
    v_now - interval '2 hours 45 minutes',
    v_now - interval '1 hour',
    v_now - interval '5 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false then
    raise exception 'FAIL (a5): past close_at was accepted: %', v_res;
  end if;

  -- =========================================================================
  -- (b) Overlap rejected with code = 'OVERLAP'
  -- =========================================================================
  v_res := public.admin_create_scheduled_session(
    'TDD Future Shift 1', 'morning',
    v_now + interval '2 hours',
    v_now + interval '2 hours 15 minutes',
    v_now + interval '4 hours',
    v_now + interval '5 hours'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true or (v_res->>'id') is null then
    raise exception 'FAIL (b1): valid scheduled session rejected: %', v_res;
  end if;
  v_sched1_id := (v_res->>'id')::uuid;

  -- Overlapping interval
  v_res := public.admin_create_scheduled_session(
    'TDD Overlap Shift', 'afternoon',
    v_now + interval '3 hours',
    v_now + interval '3 hours 15 minutes',
    v_now + interval '5 hours 30 minutes',
    v_now + interval '6 hours'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false or coalesce(v_res->>'code', '') <> 'OVERLAP' then
    raise exception 'FAIL (b2): overlap should be rejected with code OVERLAP, got: %', v_res;
  end if;

  -- Adjacent non-overlapping interval (open_at = S1.close_at) should succeed
  v_res := public.admin_create_scheduled_session(
    'TDD Future Shift 2', 'custom',
    v_now + interval '5 hours',
    v_now + interval '5 hours 15 minutes',
    v_now + interval '7 hours',
    v_now + interval '8 hours'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (b3): adjacent non-overlapping shift rejected: %', v_res;
  end if;
  v_sched3_id := (v_res->>'id')::uuid;

  -- List & edit & delete scheduled row
  v_res := public.admin_list_scheduled_sessions(false);
  if coalesce((v_res->>'ok')::boolean, false) <> true or jsonb_array_length(v_res->'items') <> 2 then
    raise exception 'FAIL (b4): admin_list_scheduled_sessions expected 2 items, got: %', v_res;
  end if;

  -- (b4.1) Edit scheduled row shifting within its own window (must NOT self-overlap!)
  v_res := public.admin_update_scheduled_session(
    v_sched1_id,
    'TDD Future Shift 1 (Edited)',
    'morning',
    v_now + interval '2 hours 10 minutes',
    v_now + interval '2 hours 20 minutes',
    v_now + interval '4 hours 15 minutes',
    v_now + interval '4 hours 50 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true
     or coalesce(v_res->'item'->>'session_name', '') <> 'TDD Future Shift 1 (Edited)' then
    raise exception 'FAIL (b4.1): admin_update_scheduled_session self-window edit failed: %', v_res;
  end if;

  -- (b4.2) Edit scheduled row overlapping with S3 (+5h..+8h) must be rejected with OVERLAP
  v_res := public.admin_update_scheduled_session(
    v_sched1_id,
    'TDD Overlap Edit',
    'morning',
    v_now + interval '2 hours 10 minutes',
    v_now + interval '2 hours 20 minutes',
    v_now + interval '4 hours 30 minutes',
    v_now + interval '5 hours 30 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false or coalesce(v_res->>'code', '') <> 'OVERLAP' then
    raise exception 'FAIL (b4.2): overlapping edit should be rejected with OVERLAP, got: %', v_res;
  end if;

  -- (b4.3) Edit scheduled row with invalid time order must be rejected
  v_res := public.admin_update_scheduled_session(
    v_sched1_id,
    'TDD Bad Order Edit',
    'morning',
    v_now + interval '3 hours',
    v_now + interval '2 hours',
    v_now + interval '4 hours',
    v_now + interval '4 hours 50 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false or coalesce(v_res->>'code', '') <> 'INVALID_TIME_ORDER' then
    raise exception 'FAIL (b4.3): invalid time order edit should be rejected, got: %', v_res;
  end if;

  v_res := public.admin_delete_scheduled_session(v_sched3_id);
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (b5): admin_delete_scheduled_session failed: %', v_res;
  end if;
  if exists(select 1 from public.scheduled_sessions where id = v_sched3_id) then
    raise exception 'FAIL (b6): scheduled row should be hard-deleted when status = scheduled';
  end if;

  -- =========================================================================
  -- (c) Scheduled session does NOT open early, DOES auto-open at open_at
  -- =========================================================================
  -- Right now only S1 (+2h) is scheduled -> get_open_session() must return NULL (no blind auto-session!)
  v_open := public.get_open_session();
  if v_open is not null then
    raise exception 'FAIL (c0): get_open_session() created a blind session when nothing was due: %', v_open;
  end if;

  -- Create a future schedule (+10m), verify still NULL, then advance open_at <= now()
  v_res := public.admin_create_scheduled_session(
    'TDD Due Shift', 'custom',
    v_now + interval '10 minutes',
    v_now + interval '25 minutes',
    v_now + interval '90 minutes',
    v_now + interval '115 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (c1): could not create TDD Due Shift: %', v_res;
  end if;
  v_sched_due_id := (v_res->>'id')::uuid;

  v_open := public.get_open_session();
  if v_open is not null then
    raise exception 'FAIL (c2): schedule opened before open_at: %', v_open;
  end if;

  -- Simulate clock reaching open_at
  update public.scheduled_sessions
  set open_at = v_now - interval '1 minute'
  where id = v_sched_due_id;

  v_open := public.get_open_session();
  if v_open is null then
    raise exception 'FAIL (c3): scheduled session did not auto-open at open_at';
  end if;
  if v_open->>'session_name' <> 'TDD Due Shift'
     or coalesce(v_open->>'phase', '') <> 'checkin'
     or coalesce((v_open->>'is_auto')::boolean, false) <> true
     or length(coalesce(v_open->>'qr_token', '')) <> 64
     or not (v_open ? 'id' and v_open ? 'duration_min' and v_open ? 'warn_before_min' and v_open ? 'started_at' and v_open ? 'qr_born_at' and v_open ? 'camera' and v_open ? 'last_checkin') then
    raise exception 'FAIL (c4): get_open_session() payload mismatch / FRZ-001 break: %', v_open;
  end if;

  v_sid := (v_open->>'id')::uuid;
  select * into v_sched_row from public.scheduled_sessions where id = v_sched_due_id;
  if v_sched_row.status <> 'opened' or v_sched_row.opened_session_id <> v_sid then
    raise exception 'FAIL (c5): scheduled_sessions not updated to opened: %', row_to_json(v_sched_row);
  end if;

  -- =========================================================================
  -- (d) Deleting opened session does NOT re-create on get_open_session()
  -- =========================================================================
  v_res := public.admin_delete_session(v_sid);
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (d1): admin_delete_session failed: %', v_res;
  end if;

  select * into v_sched_row from public.scheduled_sessions where id = v_sched_due_id;
  if v_sched_row.status <> 'cancelled' or v_sched_row.opened_session_id is not null then
    raise exception 'FAIL (d2): scheduled_sessions not marked cancelled after admin_delete_session: %', row_to_json(v_sched_row);
  end if;

  if exists(select 1 from public.sessions where id = v_sid) then
    raise exception 'FAIL (d3): session row still exists after admin_delete_session';
  end if;

  -- Call get_open_session() twice -> must stay NULL (ZERO zombie session!)
  if public.get_open_session() is not null or public.get_open_session() is not null then
    raise exception 'FAIL (d4): ZOMBIE SESSION re-created after admin_delete_session!';
  end if;

  -- =========================================================================
  -- (e) admin_set_session_phase toggles checkout <-> checkin without flip-back
  -- =========================================================================
  v_res := public.admin_create_scheduled_session(
    'TDD Phase & Checkout Shift', 'custom',
    v_now - interval '5 minutes',
    v_now + interval '10 minutes',
    v_now + interval '60 minutes',
    v_now + interval '110 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (e0): failed creating active scheduled session: %', v_res;
  end if;
  v_sched_phase_id := (v_res->>'id')::uuid;

  v_open := public.get_open_session();
  if v_open is null or v_open->>'session_name' <> 'TDD Phase & Checkout Shift' then
    raise exception 'FAIL (e1): active scheduled session did not open immediately: %', v_open;
  end if;
  v_sid := (v_open->>'id')::uuid;
  v_old_token := v_open->>'qr_token';

  -- Toggle checkin -> checkout
  v_res := public.admin_set_session_phase(v_sid::text, 'checkout');
  if coalesce((v_res->>'ok')::boolean, false) <> true
     or v_res->>'phase' <> 'checkout'
     or v_res->>'qr_token' = v_old_token
     or length(coalesce(v_res->>'qr_token', '')) <> 64
     or (v_res->>'checkout_start_at')::timestamptz > now() then
    raise exception 'FAIL (e2): admin_set_session_phase(checkout) unexpected result: %', v_res;
  end if;
  v_co_token := v_res->>'qr_token';

  -- Toggle checkout -> checkin
  v_res := public.admin_set_session_phase(v_sid::text, 'checkin');
  if coalesce((v_res->>'ok')::boolean, false) <> true
     or v_res->>'phase' <> 'checkin'
     or v_res->>'qr_token' = v_co_token
     or (v_res->>'checkout_start_at') is not null then
    raise exception 'FAIL (e3): admin_set_session_phase(checkin) unexpected result: %', v_res;
  end if;

  -- Run sync_scheduled_sessions() & get_open_session() -> MUST stay checkin!
  perform public.sync_scheduled_sessions();
  v_open := public.get_open_session();
  if coalesce(v_open->>'phase', '') <> 'checkin' then
    raise exception 'FAIL (e4): sync_scheduled_sessions flipped phase back to checkout! %', v_open;
  end if;

  -- =========================================================================
  -- (f) admin_manual_checkout clears early_leave fine & keeps late fine
  -- =========================================================================
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, checked_out_at, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  values (
    v_sid, v_test_mssv, 'TDD Student', 'đi muộn', 'Xưởng', 'Trễ +15p',
    15, 15000, null, true, 50000, 0, 65000
  )
  on conflict (session_id, mssv) do update set
    status = 'đi muộn',
    note = 'Trễ +15p',
    late_minutes = 15,
    late_fine_vnd = 15000,
    checked_out_at = null,
    early_leave = true,
    early_leave_fine_vnd = 50000,
    absent_fine_vnd = 0,
    total_fine_vnd = 65000;

  v_res := public.admin_manual_checkout(v_sid::text, v_test_mssv);
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (f1): admin_manual_checkout failed: %', v_res;
  end if;

  select * into v_att from public.attendance where session_id = v_sid and mssv = v_test_mssv;
  if v_att.checked_out_at is null
     or v_att.early_leave <> false
     or v_att.early_leave_fine_vnd <> 0
     or v_att.late_fine_vnd <> 15000
     or v_att.total_fine_vnd <> 15000 then
    raise exception 'FAIL (f2): attendance row after admin_manual_checkout invalid: %', row_to_json(v_att);
  end if;

  -- (f.5) Editing an OPENED (running) scheduled session syncs the live session row
  v_res := public.admin_update_scheduled_session(
    v_sched_phase_id,
    'TDD Phase & Checkout Shift (Renamed Live)',
    'custom',
    v_now - interval '5 minutes',
    v_now + interval '10 minutes',
    v_now + interval '70 minutes',
    v_now + interval '115 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception 'FAIL (f3): editing running scheduled session failed: %', v_res;
  end if;
  if not exists(
    select 1 from public.sessions
    where id = v_sid
      and session_name = 'TDD Phase & Checkout Shift (Renamed Live)'
      and checkout_end_at = v_now + interval '115 minutes'
  ) then
    raise exception 'FAIL (f4): live session was not synced after editing running scheduled session';
  end if;

  -- Verify auto-close marks scheduled_sessions as closed
  update public.sessions
  set checkout_end_at = v_now - interval '1 minute'
  where id = v_sid;
  perform public.sync_scheduled_sessions();

  if exists(select 1 from public.sessions where id = v_sid and is_open = true) then
    raise exception 'FAIL (g1): expired session was not closed by sync_scheduled_sessions';
  end if;
  select * into v_sched_row from public.scheduled_sessions where id = v_sched_phase_id;
  if v_sched_row.status <> 'closed' then
    raise exception 'FAIL (g2): scheduled_sessions not marked closed after expiry: %', row_to_json(v_sched_row);
  end if;

  -- (g3) Editing a CLOSED scheduled session must be rejected with INVALID_STATUS
  v_res := public.admin_update_scheduled_session(
    v_sched_phase_id,
    'Cannot Edit Closed',
    'custom',
    v_now + interval '10 minutes',
    v_now + interval '20 minutes',
    v_now + interval '40 minutes',
    v_now + interval '60 minutes'
  );
  if coalesce((v_res->>'ok')::boolean, true) <> false or coalesce(v_res->>'code', '') <> 'INVALID_STATUS' then
    raise exception 'FAIL (g3): closed scheduled session should reject edits with INVALID_STATUS, got: %', v_res;
  end if;

  -- =========================================================================
  -- (h) Reopening or toggling checkout phase on an expired manual session extends checkout_end_at
  -- =========================================================================
  insert into public.sessions(
    session_name, is_open, duration_min, warn_before_min, started_at,
    qr_token, qr_born_at, is_auto, phase
  )
  values (
    'TDD Expired Manual Session', false, 90, 30, v_now - interval '3 hours',
    replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
    v_now - interval '3 hours', false, 'checkin'
  )
  returning id into v_sid;

  v_res := public.admin_reopen_session(v_sid::text);
  if coalesce((v_res->>'ok')::boolean, false) <> true
     or (v_res->>'checkout_end_at') is null
     or (v_res->>'checkout_end_at')::timestamptz <= now() then
    raise exception 'FAIL (h1): admin_reopen_session did not extend expired manual session: %', v_res;
  end if;

  v_open := public.get_open_session();
  if v_open is null or v_open->>'id' <> v_sid::text then
    raise exception 'FAIL (h2): get_open_session() did not return reopened expired manual session: %', v_open;
  end if;

  -- Simulate session passing original duration_min with checkout_end_at = null while still is_open = true
  update public.sessions
  set checkout_end_at = null, phase = 'checkin'
  where id = v_sid;

  v_res := public.admin_set_session_phase(v_sid::text, 'checkout');
  if coalesce((v_res->>'ok')::boolean, false) <> true
     or v_res->>'phase' <> 'checkout'
     or (v_res->>'checkout_end_at') is null
     or (v_res->>'checkout_end_at')::timestamptz <= now() then
    raise exception 'FAIL (h3): admin_set_session_phase(checkout) did not extend expired manual session: %', v_res;
  end if;

  v_open := public.get_open_session();
  if v_open is null or v_open->>'id' <> v_sid::text or v_open->>'phase' <> 'checkout' then
    raise exception 'FAIL (h4): get_open_session() did not return checkout-extended session: %', v_open;
  end if;

end;
$test$;

select 'PASS: All scheduled_sessions & quick_checkout TDD checks passed!' as result;
rollback;
