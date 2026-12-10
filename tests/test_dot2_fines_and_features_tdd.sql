-- ============================================================================
-- TDD DB Test (ROLLBACK-only): TASK-076 Đợt 2 — Monthly Fine Fund & Payments
-- Tests:
--   [F1] monthly_fine_payments table exists with RLS enabled
--   [F2] admin_get_monthly_fines & admin_set_monthly_fine_paid reject anon/student
--   [F3] admin_get_monthly_fines aggregates monthly fines accurately for admin
--   [F4] admin_set_monthly_fine_paid toggles paid=true / paid=false & persists
-- ============================================================================

begin;

do $$
declare
  v_admin_uid uuid;
  v_student_uid uuid;
  v_student_mssv text;
  v_session_id uuid;
  v_month text := '2099-05';
  v_res jsonb;
  v_row jsonb;
  v_rls_enabled boolean;
begin
  -- 1. Check table & RLS
  select relrowsecurity into v_rls_enabled
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'monthly_fine_payments';

  if v_rls_enabled is distinct from true then
    raise exception '[F1 FAIL] public.monthly_fine_payments missing or RLS disabled (got %)', v_rls_enabled;
  end if;

  -- Check anon does NOT have EXECUTE on either RPC
  if has_function_privilege('anon', 'public.admin_get_monthly_fines(text)', 'EXECUTE') then
    raise exception '[F2 FAIL] anon must NOT have EXECUTE on admin_get_monthly_fines';
  end if;
  if has_function_privilege('anon', 'public.admin_set_monthly_fine_paid(text,text,boolean,integer,text)', 'EXECUTE') then
    raise exception '[F2 FAIL] anon must NOT have EXECUTE on admin_set_monthly_fine_paid';
  end if;

  -- Pick a real admin and a real non-admin student
  select u.id into v_admin_uid
  from auth.users u
  join public.profiles p on p.id = u.id
  where p.role = 'admin'
  limit 1;

  select u.id, p.mssv into v_student_uid, v_student_mssv
  from auth.users u
  join public.profiles p on p.id = u.id
  where p.role = 'student' and p.mssv is not null
  limit 1;

  if v_admin_uid is null or v_student_uid is null then
    raise exception 'Test setup failed: missing admin or student profile';
  end if;

  -- 2. Student (authenticated non-admin) must be rejected with FORBIDDEN
  perform set_config('request.jwt.claim.sub', v_student_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  v_res := public.admin_get_monthly_fines(v_month);
  if coalesce((v_res->>'ok')::boolean, true) <> false or v_res->>'code' <> 'FORBIDDEN' then
    raise exception '[F2 FAIL] student call to admin_get_monthly_fines was not FORBIDDEN: %', v_res;
  end if;

  v_res := public.admin_set_monthly_fine_paid(v_student_mssv, v_month, true, 75000, 'test');
  if coalesce((v_res->>'ok')::boolean, true) <> false or v_res->>'code' <> 'FORBIDDEN' then
    raise exception '[F2 FAIL] student call to admin_set_monthly_fine_paid was not FORBIDDEN: %', v_res;
  end if;

  -- 3. Switch to admin and seed a synthetic session in 2099-05 (Vietnam time)
  perform set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);

  insert into public.sessions (name, started_at, shift_start_at, is_open, qr_token, duration_min, late_after_min)
  values (
    'TDD Monthly Fine Test Session',
    '2099-05-15T01:00:00Z',
    '2099-05-15T01:00:00Z',
    false,
    'tdd-fine-token',
    180,
    0
  )
  returning id into v_session_id;

  insert into public.attendance (
    session_id, mssv, status, late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd, created_at
  ) values (
    v_session_id, v_student_mssv, 'đi muộn', 25, 25000, true, 50000, 0, 75000, '2099-05-15T01:25:00Z'
  );

  v_res := public.admin_get_monthly_fines(v_month);
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception '[F3 FAIL] admin_get_monthly_fines failed: %', v_res;
  end if;

  select item into v_row
  from jsonb_array_elements(coalesce(v_res->'records', '[]'::jsonb)) as item
  where item->>'mssv' = v_student_mssv
  limit 1;

  if v_row is null then
    raise exception '[F3 FAIL] student % not found in admin_get_monthly_fines records: %', v_student_mssv, v_res;
  end if;

  if (v_row->>'total_fine_vnd')::int <> 75000
     or (v_row->>'late_count')::int <> 1
     or (v_row->>'early_count')::int <> 1
     or coalesce((v_row->>'paid')::boolean, true) <> false then
    raise exception '[F3 FAIL] unexpected aggregation row: %', v_row;
  end if;

  -- 4. Toggle paid = true then paid = false
  v_res := public.admin_set_monthly_fine_paid(v_student_mssv, v_month, true, 75000, 'Thu tiền mặt');
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception '[F4 FAIL] admin_set_monthly_fine_paid(true) failed: %', v_res;
  end if;

  v_res := public.admin_get_monthly_fines(v_month);
  select item into v_row
  from jsonb_array_elements(coalesce(v_res->'records', '[]'::jsonb)) as item
  where item->>'mssv' = v_student_mssv
  limit 1;

  if coalesce((v_row->>'paid')::boolean, false) <> true or (v_row->>'paid_amount_vnd')::int <> 75000 then
    raise exception '[F4 FAIL] expected paid=true, paid_amount_vnd=75000, got: %', v_row;
  end if;

  v_res := public.admin_set_monthly_fine_paid(v_student_mssv, v_month, false, 0, '');
  if coalesce((v_res->>'ok')::boolean, false) <> true then
    raise exception '[F4 FAIL] admin_set_monthly_fine_paid(false) failed: %', v_res;
  end if;

  v_res := public.admin_get_monthly_fines(v_month);
  select item into v_row
  from jsonb_array_elements(coalesce(v_res->'records', '[]'::jsonb)) as item
  where item->>'mssv' = v_student_mssv
  limit 1;

  if coalesce((v_row->>'paid')::boolean, true) <> false then
    raise exception '[F4 FAIL] expected paid=false after reset, got: %', v_row;
  end if;

  raise notice 'ALL TASK-076 DB TDD ASSERTIONS PASSED (F1-F4)';
end $$;

rollback;
