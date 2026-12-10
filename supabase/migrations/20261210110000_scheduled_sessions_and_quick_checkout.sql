-- Migration: 20261210110000_scheduled_sessions_and_quick_checkout.sql
-- Mô tả:
--   1. Thay thế cơ chế tự động mở phiên mù theo 3 ca cố định bằng bảng public.scheduled_sessions
--      do Admin chủ động đặt lịch (tránh hoàn toàn tình trạng zombie session khi xóa phiên).
--   2. Bổ sung các RPC quản lý lịch phiên:
--      - sync_scheduled_sessions()
--      - admin_create_scheduled_session(...)
--      - admin_list_scheduled_sessions(p_include_past)
--      - admin_delete_scheduled_session(p_id)
--      - Cập nhật admin_delete_session(p_session_id) & admin_close_session(p_session_id)
--   3. Bổ sung RPC Quick Checkout & chuyển pha chủ động cho Admin:
--      - admin_set_session_phase(p_session_id, p_phase)
--      - admin_manual_checkout(p_session_id, p_mssv)
--   4. Bảo toàn 100% payload get_open_session() tương thích FRZ-001 (ESP32 Kiosk LCD).

begin;

-- =====================================================================
-- 1. BẢNG LỊCH HẸN PHIÊN ĐIỂM DANH (public.scheduled_sessions)
-- =====================================================================
create table if not exists public.scheduled_sessions (
  id uuid primary key default gen_random_uuid(),
  session_name text not null check (length(btrim(session_name)) > 0),
  shift_code text check (shift_code is null or shift_code in ('morning', 'afternoon', 'evening', 'custom')),
  open_at timestamptz not null,
  shift_start_at timestamptz not null,
  checkout_start_at timestamptz not null,
  close_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'opened', 'closed', 'cancelled')),
  opened_session_id uuid references public.sessions(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint scheduled_sessions_time_order_chk
    check (open_at <= shift_start_at and shift_start_at < checkout_start_at and checkout_start_at < close_at)
);

create index if not exists idx_scheduled_sessions_status_open_at
  on public.scheduled_sessions(status, open_at);

create index if not exists idx_scheduled_sessions_opened_session_id
  on public.scheduled_sessions(opened_session_id)
  where opened_session_id is not null;

alter table public.scheduled_sessions enable row level security;

drop policy if exists "scheduled_sessions_authenticated_read" on public.scheduled_sessions;
create policy "scheduled_sessions_authenticated_read"
  on public.scheduled_sessions for select
  to authenticated
  using (true);

drop policy if exists "scheduled_sessions_admin_all" on public.scheduled_sessions;
create policy "scheduled_sessions_admin_all"
  on public.scheduled_sessions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Gỡ unique index cũ (shift_date, shift_code) để Admin có thể đặt nhiều ca custom trong ngày
-- hoặc đặt lịch thay thế sau khi hủy một phiên cũ mà không bị lỗi unique_violation.
drop index if exists public.idx_sessions_auto_shift_unique;

-- =====================================================================
-- 2. TẮT TỰ ĐỘNG MỞ PHIÊN MÙ (GIỮ BẢNG auto_session_settings TƯƠNG THÍCH)
-- =====================================================================
update public.auto_session_settings
set enabled = false,
    updated_at = now();

-- =====================================================================
-- 3. ĐỒNG BỘ LỊCH HẸN PHIÊN (sync_scheduled_sessions)
-- =====================================================================
create or replace function public.sync_scheduled_sessions()
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_now timestamptz := now();
  v_expired record;
  v_switch record;
  v_sched public.scheduled_sessions%rowtype;
  v_has_open boolean := false;
  v_new_id uuid;
  v_token text;
  v_dur_min integer;
  v_shift_dur_min integer;
  v_phase text;
  v_shift_date date;
begin
  -- Không block concurrent polling từ Kiosk nếu transaction khác đang chạy sync
  if not pg_try_advisory_xact_lock(748291045) then
    return;
  end if;

  -- Step A: Chốt phạt & đóng các phiên đang mở đã quá checkout_end_at
  for v_expired in
    select id from public.sessions
    where is_open = true
      and checkout_end_at is not null
      and checkout_end_at <= v_now
  loop
    perform public.finalize_session_penalties(v_expired.id);
    update public.scheduled_sessions
    set status = 'closed'
    where opened_session_id = v_expired.id
      and status = 'opened';
  end loop;

  -- Step B: Chuyển pha sang checkout & xoay QR token mới cho phiên mở tới giờ checkout_start_at
  for v_switch in
    select id from public.sessions
    where is_open = true
      and checkout_start_at is not null
      and v_now >= checkout_start_at
      and coalesce(phase, 'checkin') <> 'checkout'
  loop
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    update public.sessions
    set phase = 'checkout',
        qr_token = v_token,
        qr_born_at = v_now
    where id = v_switch.id;
  end loop;

  -- Step C: Đánh dấu 'closed' cho các lịch hẹn quá hạn close_at nhưng chưa từng mở
  update public.scheduled_sessions
  set status = 'closed'
  where status = 'scheduled'
    and close_at <= v_now;

  -- Step D: Nếu hiện KHÔNG có phiên nào đang mở -> mở lịch hẹn sớm nhất đã tới open_at và chưa quá close_at
  select exists(
    select 1
    from public.sessions s
    where s.is_open = true
      and (
        (s.checkout_end_at is not null and s.checkout_end_at > v_now)
        or (s.checkout_end_at is null and (s.duration_min is null or s.started_at + s.duration_min * interval '1 minute' > v_now))
      )
  ) into v_has_open;

  if v_has_open then
    return;
  end if;

  select * into v_sched
  from public.scheduled_sessions
  where status = 'scheduled'
    and open_at <= v_now
    and close_at > v_now
  order by open_at asc, created_at asc
  limit 1;

  if not found then
    return;
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_dur_min := greatest(1, ceil(extract(epoch from (v_sched.close_at - v_now)) / 60.0)::int);
  v_shift_dur_min := greatest(1, ceil(extract(epoch from (v_sched.checkout_start_at - v_sched.shift_start_at)) / 60.0)::int);
  v_phase := case when v_now >= v_sched.checkout_start_at then 'checkout' else 'checkin' end;
  v_shift_date := (v_sched.shift_start_at at time zone 'Asia/Ho_Chi_Minh')::date;

  insert into public.sessions(
    session_name, is_open, duration_min, warn_before_min, started_at,
    qr_token, qr_born_at,
    is_auto, shift_code, shift_date, shift_start_at, checkout_start_at, checkout_end_at, phase
  )
  values (
    v_sched.session_name,
    true,
    v_dur_min,
    30,
    v_now,
    v_token,
    v_now,
    true,
    v_sched.shift_code,
    v_shift_date,
    v_sched.shift_start_at,
    v_sched.checkout_start_at,
    v_sched.close_at,
    v_phase
  )
  returning id into v_new_id;

  -- Tự động chèn vắng có phép:
  -- 1. Học trường ME (bỏ qua báo nghỉ tinh_trang in (1, 2))
  insert into public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  select distinct on (st.mssv)
    v_new_id, st.mssv, st.name, 'vắng có phép', 'Học trường',
    (case when coalesce(sch.tinh_trang, 0) = 6 then 'Lịch thi: ' else 'Lịch học: ' end)
      || sch.subject_name || coalesce(' (' || sch.room_name || ')', ''),
    0
  from public.students st
  join public.student_schedules sch on sch.mssv = st.mssv
  where coalesce(st.is_active, true) = true
    and sch.start_time < v_sched.checkout_start_at
    and sch.end_time > v_sched.shift_start_at
    and coalesce(sch.tinh_trang, 0) not in (1, 2)
  order by st.mssv, sch.start_time asc
  on conflict (session_id, mssv) do nothing;

  -- 2. Lịch ngoài
  insert into public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  select distinct on (st.mssv)
    v_new_id, st.mssv, st.name, 'vắng có phép', 'Lịch ngoài',
    'Lịch ngoài: ' || ext.subject_name || coalesce(' (' || ext.room_name || ')', ''),
    0
  from public.students st
  join public.student_external_schedules ext on ext.mssv = st.mssv
  where coalesce(st.is_active, true) = true
    and public.external_schedule_covers_session(
      ext.start_date, ext.end_date, ext.days_of_week, ext.start_time, ext.end_time,
      v_sched.shift_start_at, v_shift_dur_min
    )
  order by st.mssv, ext.start_time asc
  on conflict (session_id, mssv) do nothing;

  -- 3. Đơn xin nghỉ phép ĐÃ DUYỆT sẵn trong hệ thống
  insert into public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  select distinct on (r.mssv)
    v_new_id, r.mssv, coalesce(st.name, r.mssv), 'vắng có phép', 'Xin nghỉ',
    coalesce(
      'Nghỉ phép (' || case r.leave_period
        when 'morning' then 'Buổi sáng'
        when 'afternoon' then 'Buổi chiều'
        when 'evening' then 'Buổi tối'
        else 'Cả ngày'
      end || '): ' || r.reason,
      'Nghỉ phép (đã duyệt)'
    ),
    0
  from public.leave_requests r
  left join public.students st on st.mssv = r.mssv
  where r.status = 'approved'
    and public.leave_request_covers_session(r.leave_date, r.leave_period, v_sched.shift_start_at, v_shift_dur_min)
  order by r.mssv, r.created_at desc
  on conflict (session_id, mssv) do update set
    status = 'vắng có phép',
    category = 'Xin nghỉ',
    note = excluded.note,
    total_fine_vnd = 0;

  update public.scheduled_sessions
  set status = 'opened',
      opened_session_id = v_new_id
  where id = v_sched.id;
end;
$function$;

-- Thay thế ensure_auto_session() để CHỈ gọi sync_scheduled_sessions()
create or replace function public.ensure_auto_session()
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
begin
  perform public.sync_scheduled_sessions();
end;
$function$;

-- =====================================================================
-- 4. RPC QUẢN LÝ LỊCH HẸN PHIÊN CHO ADMIN
-- =====================================================================
create or replace function public.admin_create_scheduled_session(
  p_name text,
  p_shift_code text,
  p_open_at timestamptz,
  p_shift_start_at timestamptz,
  p_checkout_start_at timestamptz,
  p_close_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_name text := left(btrim(coalesce(p_name, '')), 120);
  v_shift_code text := lower(btrim(coalesce(p_shift_code, 'custom')));
  v_now timestamptz := now();
  v_overlap record;
  v_item public.scheduled_sessions%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if v_name = '' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_NAME', 'message', 'Vui lòng nhập tên phiên.');
  end if;

  if v_shift_code = '' then
    v_shift_code := 'custom';
  end if;
  if v_shift_code not in ('morning', 'afternoon', 'evening', 'custom') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SHIFT_CODE', 'message', 'Loại ca không hợp lệ.');
  end if;

  if p_open_at is null or p_shift_start_at is null or p_checkout_start_at is null or p_close_at is null then
    return jsonb_build_object('ok', false, 'code', 'INVALID_TIME', 'message', 'Thiếu mốc thời gian của lịch phiên.');
  end if;

  if not (p_open_at <= p_shift_start_at and p_shift_start_at < p_checkout_start_at and p_checkout_start_at < p_close_at) then
    return jsonb_build_object(
      'ok', false,
      'code', 'INVALID_TIME_ORDER',
      'message', 'Thứ tự thời gian không hợp lệ (Mở phiên <= Vào ca < Bắt đầu Checkout < Đóng phiên).'
    );
  end if;

  if p_close_at <= v_now then
    return jsonb_build_object('ok', false, 'code', 'PAST_CLOSE_TIME', 'message', 'Thời gian đóng phiên phải ở tương lai.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  -- Đồng bộ trước để dọn các lịch cũ đã quá hạn
  perform public.sync_scheduled_sessions();

  select id, session_name, open_at, close_at into v_overlap
  from public.scheduled_sessions
  where status in ('scheduled', 'opened')
    and open_at < p_close_at
    and close_at > p_open_at
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'code', 'OVERLAP',
      'message', 'Khung giờ bị trùng với lịch "' || v_overlap.session_name || '".'
    );
  end if;

  insert into public.scheduled_sessions(
    session_name, shift_code, open_at, shift_start_at, checkout_start_at, close_at, status
  )
  values (
    v_name, v_shift_code, p_open_at, p_shift_start_at, p_checkout_start_at, p_close_at, 'scheduled'
  )
  returning * into v_item;

  perform public.sync_scheduled_sessions();

  select * into v_item from public.scheduled_sessions where id = v_item.id;

  return jsonb_build_object(
    'ok', true,
    'id', v_item.id,
    'item', to_jsonb(v_item)
  );
end;
$function$;

create or replace function public.admin_list_scheduled_sessions(
  p_include_past boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_items jsonb;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  perform public.sync_scheduled_sessions();

  select coalesce(jsonb_agg(to_jsonb(t) order by t.open_at asc, t.created_at asc), '[]'::jsonb)
  into v_items
  from (
    select
      sc.id,
      sc.session_name,
      sc.shift_code,
      sc.open_at,
      sc.shift_start_at,
      sc.checkout_start_at,
      sc.close_at,
      sc.status,
      sc.opened_session_id,
      sc.created_at,
      s.is_open as session_is_open,
      s.phase as session_phase
    from public.scheduled_sessions sc
    left join public.sessions s on s.id = sc.opened_session_id
    where coalesce(p_include_past, false) = true
       or sc.status in ('scheduled', 'opened')
       or sc.close_at >= now() - interval '12 hours'
    order by sc.open_at asc, sc.created_at asc
  ) t;

  return jsonb_build_object('ok', true, 'items', v_items);
end;
$function$;

create or replace function public.admin_delete_scheduled_session(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_row public.scheduled_sessions%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if p_id is null then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu ID lịch phiên.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  select * into v_row from public.scheduled_sessions where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy lịch phiên.');
  end if;

  if v_row.status = 'scheduled' then
    delete from public.scheduled_sessions where id = p_id;
    return jsonb_build_object('ok', true, 'action', 'deleted', 'id', p_id, 'message', 'Đã xóa lịch phiên.');
  else
    update public.scheduled_sessions
    set status = 'cancelled'
    where id = p_id;
    return jsonb_build_object('ok', true, 'action', 'cancelled', 'id', p_id, 'message', 'Đã hủy lịch phiên.');
  end if;
end;
$function$;

-- =====================================================================
-- 5. CẬP NHẬT admin_delete_session & admin_close_session (CHỐNG ZOMBIE)
-- =====================================================================
create or replace function public.admin_delete_session(p_session_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền thực hiện hành động này.');
  end if;

  if p_session_id is null then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu mã phiên cần xóa.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  -- Đánh dấu lịch hẹn liên kết là cancelled trước khi xóa phiên -> Đảm bảo ZERO zombie re-creation
  update public.scheduled_sessions
  set status = 'cancelled',
      opened_session_id = null
  where opened_session_id = p_session_id;

  delete from public.kiosk_checkin_display_events where session_id = p_session_id;
  delete from public.attendance where session_id = p_session_id;
  delete from public.sessions where id = p_session_id;

  return jsonb_build_object('ok', true, 'message', 'Đã xóa phiên thành công.');
exception
  when others then
    return jsonb_build_object('ok', false, 'message', sqlerrm);
end;
$function$;

create or replace function public.admin_close_session(p_session_id text default null::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $function$
declare
  v_sid uuid;
  v_session public.sessions%rowtype;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;

  v_sid := v_session.id;
  if v_sid is not null then
    perform public.finalize_session_penalties(v_sid);
    update public.scheduled_sessions
    set status = 'closed'
    where opened_session_id = v_sid
      and status = 'opened';
  end if;

  update public.scheduled_sessions
  set status = 'closed'
  where status = 'opened'
    and opened_session_id in (select id from public.sessions where is_open = true);

  update public.sessions set is_open = false where is_open = true;
  return jsonb_build_object('ok', true);
end;
$function$;

-- =====================================================================
-- 6. QUICK CHECKOUT RPCs (admin_set_session_phase & admin_manual_checkout)
-- =====================================================================
create or replace function public.admin_set_session_phase(
  p_session_id text,
  p_phase text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_phase text := lower(btrim(coalesce(p_phase, '')));
  v_session public.sessions%rowtype;
  v_now timestamptz := now();
  v_token text;
  v_new_co_start timestamptz;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if v_phase not in ('checkin', 'checkout') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_PHASE', 'message', 'Pha không hợp lệ (chỉ chấp nhận checkin hoặc checkout).');
  end if;

  perform pg_advisory_xact_lock(748291045);

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session
    from public.sessions
    where id::text = btrim(p_session_id)
      and is_open = true;
  else
    select * into v_session
    from public.sessions
    where is_open = true
    order by started_at desc
    limit 1;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_OPEN_SESSION', 'message', 'Không tìm thấy phiên điểm danh đang mở.');
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  if v_phase = 'checkout' then
    v_new_co_start := least(coalesce(v_session.checkout_start_at, v_now), v_now);
  else
    -- Khi chuyển ngược về checkin: nếu checkout_start_at <= now() thì xóa về null
    -- để sync_scheduled_sessions() không tự động lật ngược lại checkout ngay lập tức.
    v_new_co_start := case
      when v_session.checkout_start_at is not null and v_session.checkout_start_at <= v_now then null
      else v_session.checkout_start_at
    end;
  end if;

  update public.sessions
  set phase = v_phase,
      qr_token = v_token,
      qr_born_at = v_now,
      checkout_start_at = v_new_co_start
  where id = v_session.id;

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'phase', v_phase,
    'qr_token', v_token,
    'qr_born_at', v_now,
    'checkout_start_at', v_new_co_start
  );
end;
$function$;

create or replace function public.admin_manual_checkout(
  p_session_id text,
  p_mssv text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_att public.attendance%rowtype;
  v_now timestamptz := now();
  v_hhmi text;
  v_total_fine integer;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu MSSV.');
  end if;

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session
    from public.sessions
    where id::text = btrim(p_session_id);
  else
    select * into v_session
    from public.sessions
    where is_open = true
    order by started_at desc
    limit 1;
  end if;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Không tìm thấy phiên điểm danh.');
  end if;

  select * into v_att
  from public.attendance
  where session_id = v_session.id
    and upper(btrim(mssv)) = upper(v_mssv)
  limit 1;

  if not found or v_att.status not in ('có mặt', 'đi muộn') then
    return jsonb_build_object(
      'ok', false,
      'code', 'NOT_CHECKED_IN',
      'message', 'Sinh viên chưa điểm danh có mặt hoặc đi muộn trong phiên này.'
    );
  end if;

  v_hhmi := to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI');
  v_total_fine := least(100000, coalesce(v_att.late_fine_vnd, 0));

  update public.attendance
  set checked_out_at = v_now,
      early_leave = false,
      early_leave_fine_vnd = 0,
      total_fine_vnd = v_total_fine,
      note = case
        when coalesce(btrim(note), '') = '' then 'Admin checkout ' || v_hhmi
        else left(note || ' · Admin checkout ' || v_hhmi, 200)
      end
  where id = v_att.id;

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'mssv', v_att.mssv,
    'checked_out_at', v_now,
    'early_leave', false,
    'early_leave_fine_vnd', 0,
    'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
    'total_fine_vnd', v_total_fine
  );
end;
$function$;

-- =====================================================================
-- 7. PHÂN QUYỀN EXECUTE & RELOAD SCHEMA CACHE
-- =====================================================================
revoke all on function public.sync_scheduled_sessions() from public, anon;
grant execute on function public.sync_scheduled_sessions() to authenticated, service_role;

revoke all on function public.ensure_auto_session() from public, anon;
grant execute on function public.ensure_auto_session() to authenticated, service_role;

revoke all on function public.admin_create_scheduled_session(text, text, timestamptz, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_create_scheduled_session(text, text, timestamptz, timestamptz, timestamptz, timestamptz) to authenticated, service_role;

revoke all on function public.admin_list_scheduled_sessions(boolean) from public, anon;
grant execute on function public.admin_list_scheduled_sessions(boolean) to authenticated, service_role;

revoke all on function public.admin_delete_scheduled_session(uuid) from public, anon;
grant execute on function public.admin_delete_scheduled_session(uuid) to authenticated, service_role;

revoke all on function public.admin_delete_session(uuid) from public, anon;
grant execute on function public.admin_delete_session(uuid) to authenticated, service_role;

revoke all on function public.admin_close_session(text) from public, anon;
grant execute on function public.admin_close_session(text) to authenticated, service_role;

revoke all on function public.admin_set_session_phase(text, text) from public, anon;
grant execute on function public.admin_set_session_phase(text, text) to authenticated, service_role;

revoke all on function public.admin_manual_checkout(text, text) from public, anon;
grant execute on function public.admin_manual_checkout(text, text) to authenticated, service_role;

grant execute on function public.get_open_session() to anon, authenticated, service_role;

notify pgrst, 'reload schema';
commit;
