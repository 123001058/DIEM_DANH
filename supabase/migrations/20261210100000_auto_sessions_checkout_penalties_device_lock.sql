-- Migration: 20261210100000_auto_sessions_checkout_penalties_device_lock.sql
-- Mô tả:
--   1. Cấu hình tự động mở phiên theo 3 ca (Sáng 08:00-11:00, Chiều 13:30-16:30, Tối 17:30-20:30),
--      cho phép Admin chỉnh thời gian mở sớm cụ thể (early_open_min) và giờ đóng checkout ca Tối.
--   2. Luồng Checkout dùng chung mã phiên/QR động sẵn có (bảo toàn FRZ-001 ESP32 Kiosk LCD):
--      tự chuyển phase 'checkin' -> 'checkout' khi tới giờ nghỉ và xoay QR token mới.
--   3. Tính tiền phạt tự động ngay khi quét và khi chốt phiên:
--      - Đi trễ 1-30 phút: 1.000đ/phút
--      - Đi trễ >30 phút: 50.000đ/ca
--      - Về sớm (không quét checkout): 50.000đ/ca
--      - Vắng không phép: 100.000đ/ca
--      - Cộng dồn phạt trễ + về sớm áp trần tối đa 100.000đ/ca; vắng có phép = 0đ.
--   4. Khóa thiết bị 1 máy = 1 tài khoản cho sinh viên (bind_or_verify_device + admin_unlock_student_device).

begin;

-- =====================================================================
-- 1. CẤU HÌNH TỰ ĐỘNG MỞ PHIÊN (Singleton)
-- =====================================================================
create table if not exists public.auto_session_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  early_open_min integer not null default 15 check (early_open_min >= 0 and early_open_min <= 60),
  evening_checkout_close_time text not null default '21:30' check (evening_checkout_close_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  updated_at timestamptz not null default now()
);

insert into public.auto_session_settings(id, enabled, early_open_min, evening_checkout_close_time)
values (true, true, 15, '21:30')
on conflict (id) do nothing;

alter table public.auto_session_settings enable row level security;

drop policy if exists "auto_session_settings_read_all" on public.auto_session_settings;
create policy "auto_session_settings_read_all"
  on public.auto_session_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "auto_session_settings_admin_write" on public.auto_session_settings;
create policy "auto_session_settings_admin_write"
  on public.auto_session_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =====================================================================
-- 2. MỞ RỘNG BẢNG sessions, attendance, profiles
-- =====================================================================
alter table public.sessions
  add column if not exists is_auto boolean not null default false,
  add column if not exists shift_code text,
  add column if not exists shift_date date,
  add column if not exists shift_start_at timestamptz,
  add column if not exists checkout_start_at timestamptz,
  add column if not exists checkout_end_at timestamptz,
  add column if not exists phase text not null default 'checkin';

create unique index if not exists idx_sessions_auto_shift_unique
  on public.sessions(shift_date, shift_code)
  where is_auto = true and shift_date is not null and shift_code is not null;

alter table public.attendance
  add column if not exists late_minutes integer not null default 0,
  add column if not exists late_fine_vnd integer not null default 0,
  add column if not exists checked_out_at timestamptz,
  add column if not exists early_leave boolean not null default false,
  add column if not exists early_leave_fine_vnd integer not null default 0,
  add column if not exists absent_fine_vnd integer not null default 0,
  add column if not exists total_fine_vnd integer not null default 0;

alter table public.profiles
  add column if not exists locked_device_id text,
  add column if not exists device_locked_at timestamptz;

create unique index if not exists idx_profiles_locked_device_id
  on public.profiles(locked_device_id)
  where locked_device_id is not null and btrim(locked_device_id) <> '';

-- =====================================================================
-- 3. HELPER TÍNH TIỀN PHẠT & CHỐT PHIÊN
-- =====================================================================
create or replace function public.calculate_late_fine_vnd(p_late_minutes integer)
returns integer
language sql
immutable
as $function$
  select case
    when coalesce(p_late_minutes, 0) <= 0 then 0
    when p_late_minutes <= 30 then p_late_minutes * 1000
    else 50000
  end;
$function$;

create or replace function public.finalize_session_penalties(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_session public.sessions%rowtype;
begin
  select * into v_session from public.sessions where id = p_session_id;
  if not found then
    return;
  end if;

  -- 1. Ghi nhận vắng cho sinh viên active chưa có bản ghi điểm danh
  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, early_leave, early_leave_fine_vnd, absent_fine_vnd, total_fine_vnd
  )
  select
    p_session_id,
    st.mssv,
    st.name,
    case when exists(
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ) then 'vắng có phép' else 'vắng không phép' end,
    case when exists(
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ) then 'Xin nghỉ' else 'Xưởng' end,
    case when exists(
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ) then coalesce((
      select string_agg(r.reason, '; ') from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ), 'Nghỉ phép (đã duyệt)')
    else 'Vắng không phép (phạt 100.000đ)' end,
    0, 0, false, 0,
    case when exists(
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ) then 0 else 100000 end,
    case when exists(
      select 1 from public.leave_requests r
      where r.mssv = st.mssv and r.status = 'approved'
        and public.leave_request_covers_session(r.leave_date, r.leave_period, coalesce(v_session.shift_start_at, v_session.started_at), coalesce(v_session.duration_min, 180))
    ) then 0 else 100000 end
  from public.students st
  where coalesce(st.is_active, true) = true
    and not exists(
      select 1 from public.attendance a where a.session_id = p_session_id and a.mssv = st.mssv
    )
  on conflict (session_id, mssv) do nothing;

  -- 2. Với phiên có khung checkout: ai có mặt/đi muộn nhưng chưa quét checkout -> Về sớm (+50.000đ, trần 100.000đ)
  if v_session.checkout_start_at is not null then
    update public.attendance
    set
      early_leave = true,
      early_leave_fine_vnd = 50000,
      total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0) + 50000),
      note = case
        when coalesce(note, '') = '' then 'Về sớm / không checkout (+50.000đ)'
        when position('không checkout' in lower(note)) > 0 then note
        else left(note || ' · Về sớm / không checkout (+50.000đ)', 200)
      end
    where session_id = p_session_id
      and status in ('có mặt', 'đi muộn')
      and checked_out_at is null;
  end if;

  -- 3. Đảm bảo vắng có phép luôn 0đ, vắng không phép luôn 100.000đ
  update public.attendance
  set
    late_fine_vnd = 0,
    early_leave = false,
    early_leave_fine_vnd = 0,
    absent_fine_vnd = 0,
    total_fine_vnd = 0
  where session_id = p_session_id
    and status = 'vắng có phép';

  update public.attendance
  set
    absent_fine_vnd = 100000,
    total_fine_vnd = 100000
  where session_id = p_session_id
    and status = 'vắng không phép'
    and coalesce(total_fine_vnd, 0) = 0;

  update public.sessions
  set is_open = false
  where id = p_session_id;
end;
$function$;

-- =====================================================================
-- 4. HÀM TỰ ĐỘNG MỞ PHIÊN & CHUYỂN PHA CHECKOUT
-- =====================================================================
create or replace function public.ensure_auto_session()
returns void
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_cfg public.auto_session_settings%rowtype;
  v_now timestamptz := now();
  v_now_vn timestamp := (now() at time zone 'Asia/Ho_Chi_Minh');
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_min_of_day integer := extract(hour from v_now_vn)::int * 60 + extract(minute from v_now_vn)::int;
  v_early integer := 15;
  v_ev_close_min integer := 1290; -- 21:30
  v_shift_code text := null;
  v_shift_label text := null;
  v_open_min integer;
  v_start_min integer;
  v_co_start_min integer;
  v_co_end_min integer;
  v_shift_start_ts timestamptz;
  v_co_start_ts timestamptz;
  v_co_end_ts timestamptz;
  v_open_ts timestamptz;
  v_dur_min integer;
  v_phase text;
  v_existing public.sessions%rowtype;
  v_expired record;
  v_new_id uuid;
  v_token text;
begin
  -- Không block concurrent polling từ Kiosk nếu transaction khác đang chạy ensure_auto_session
  if not pg_try_advisory_xact_lock(748291045) then
    return;
  end if;

  -- 1. Chốt & đóng các phiên tự động đã quá giờ checkout_end_at
  for v_expired in
    select id from public.sessions
    where is_open = true
      and is_auto = true
      and checkout_end_at is not null
      and checkout_end_at <= v_now
  loop
    perform public.finalize_session_penalties(v_expired.id);
  end loop;

  -- Đọc cấu hình tự động
  select * into v_cfg from public.auto_session_settings where id = true;
  if not found or not v_cfg.enabled then
    return;
  end if;

  v_early := greatest(0, least(60, coalesce(v_cfg.early_open_min, 15)));
  v_ev_close_min := split_part(coalesce(v_cfg.evening_checkout_close_time, '21:30'), ':', 1)::int * 60
                  + split_part(coalesce(v_cfg.evening_checkout_close_time, '21:30'), ':', 2)::int;
  if v_ev_close_min <= 1230 then
    v_ev_close_min := 1290;
  end if;

  -- 2. Xác định ca hiện tại theo giờ Việt Nam
  -- Ca Sáng: 08:00 - 11:00, checkout 11:00 -> (13:30 - early)
  -- Ca Chiều: 13:30 - 16:30, checkout 16:30 -> (17:30 - early)
  -- Ca Tối: 17:30 - 20:30, checkout 20:30 -> evening_checkout_close_time (21:30)
  if v_min_of_day >= (480 - v_early) and v_min_of_day < (810 - v_early) then
    v_shift_code := 'morning';
    v_shift_label := 'Ca Sáng';
    v_open_min := 480 - v_early;
    v_start_min := 480;
    v_co_start_min := 660;
    v_co_end_min := 810 - v_early;
  elsif v_min_of_day >= (810 - v_early) and v_min_of_day < (1050 - v_early) then
    v_shift_code := 'afternoon';
    v_shift_label := 'Ca Chiều';
    v_open_min := 810 - v_early;
    v_start_min := 810;
    v_co_start_min := 990;
    v_co_end_min := 1050 - v_early;
  elsif v_min_of_day >= (1050 - v_early) and v_min_of_day < v_ev_close_min then
    v_shift_code := 'evening';
    v_shift_label := 'Ca Tối';
    v_open_min := 1050 - v_early;
    v_start_min := 1050;
    v_co_start_min := 1230;
    v_co_end_min := v_ev_close_min;
  else
    return;
  end if;

  v_open_ts := ((v_today::timestamp + make_interval(mins => v_open_min)) at time zone 'Asia/Ho_Chi_Minh');
  v_shift_start_ts := ((v_today::timestamp + make_interval(mins => v_start_min)) at time zone 'Asia/Ho_Chi_Minh');
  v_co_start_ts := ((v_today::timestamp + make_interval(mins => v_co_start_min)) at time zone 'Asia/Ho_Chi_Minh');
  v_co_end_ts := ((v_today::timestamp + make_interval(mins => v_co_end_min)) at time zone 'Asia/Ho_Chi_Minh');
  v_phase := case when v_now >= v_co_start_ts then 'checkout' else 'checkin' end;

  -- Kiểm tra ca hôm nay đã tồn tại chưa (kể cả đã bị Admin đóng tay -> không tự mở lại)
  select * into v_existing
  from public.sessions
  where is_auto = true
    and shift_date = v_today
    and shift_code = v_shift_code
  limit 1;

  if found then
    -- Nếu đang mở và tới giờ checkout -> chuyển pha + xoay QR token mới
    if v_existing.is_open then
      if v_existing.checkout_end_at is distinct from v_co_end_ts then
        update public.sessions
        set checkout_end_at = v_co_end_ts,
            duration_min = greatest(1, ceil(extract(epoch from (v_co_end_ts - started_at)) / 60.0)::int)
        where id = v_existing.id;
      end if;

      if v_phase = 'checkout' and coalesce(v_existing.phase, 'checkin') <> 'checkout' then
        v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
        update public.sessions
        set phase = 'checkout',
            qr_token = v_token,
            qr_born_at = v_now
        where id = v_existing.id;
      end if;
    end if;
    return;
  end if;

  -- Nếu đang có phiên mở thủ công khác đang hoạt động thì không ghi đè phiên thủ công
  if exists (
    select 1 from public.sessions
    where is_open = true
      and is_auto = false
      and (duration_min is null or started_at + duration_min * interval '1 minute' > v_now)
  ) then
    return;
  end if;

  -- Chốt & đóng bất kỳ phiên tự động cũ nào còn sót
  for v_expired in
    select id from public.sessions where is_open = true and is_auto = true
  loop
    perform public.finalize_session_penalties(v_expired.id);
  end loop;

  -- 3. Mở phiên tự động mới cho ca hiện tại
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_dur_min := greatest(1, ceil(extract(epoch from (v_co_end_ts - v_now)) / 60.0)::int);

  insert into public.sessions(
    session_name, is_open, duration_min, warn_before_min, started_at,
    qr_token, qr_born_at,
    is_auto, shift_code, shift_date, shift_start_at, checkout_start_at, checkout_end_at, phase
  )
  values (
    v_shift_label || ' ' || to_char(v_today, 'DD/MM/YYYY'),
    true,
    v_dur_min,
    30,
    v_now,
    v_token,
    v_now,
    true,
    v_shift_code,
    v_today,
    v_shift_start_ts,
    v_co_start_ts,
    v_co_end_ts,
    v_phase
  )
  returning id into v_new_id;

  -- Tự động chèn vắng có phép: 1. Học trường ME (bỏ qua báo nghỉ tinh_trang in (1, 2))
  insert into public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  select distinct on (st.mssv)
    v_new_id, st.mssv, st.name, 'vắng có phép', 'Học trường',
    (case when coalesce(sch.tinh_trang, 0) = 6 then 'Lịch thi: ' else 'Lịch học: ' end)
      || sch.subject_name || coalesce(' (' || sch.room_name || ')', ''),
    0
  from public.students st
  join public.student_schedules sch on sch.mssv = st.mssv
  where coalesce(st.is_active, true) = true
    and sch.start_time < v_co_start_ts
    and sch.end_time > v_shift_start_ts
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
      ext.start_date, ext.end_date, ext.days_of_week, ext.start_time, ext.end_time, v_shift_start_ts, 180
    )
  order by st.mssv, ext.start_time asc
  on conflict (session_id, mssv) do nothing;

  -- 3. Đơn xin nghỉ phép ĐÃ DUYỆT sẵn trong hệ thống
  insert into public.attendance(session_id, mssv, full_name, status, category, note, total_fine_vnd)
  select distinct on (r.mssv)
    v_new_id, r.mssv, coalesce(st.name, r.mssv), 'vắng có phép', 'Xin nghỉ',
    coalesce('Nghỉ phép (' || case r.leave_period when 'morning' then 'Buổi sáng' when 'afternoon' then 'Buổi chiều' when 'evening' then 'Buổi tối' else 'Cả ngày' end || '): ' || r.reason, 'Nghỉ phép (đã duyệt)'),
    0
  from public.leave_requests r
  left join public.students st on st.mssv = r.mssv
  where r.status = 'approved'
    and public.leave_request_covers_session(r.leave_date, r.leave_period, v_shift_start_ts, 180)
  order by r.mssv, r.created_at desc
  on conflict (session_id, mssv) do update set
    status = 'vắng có phép',
    category = 'Xin nghỉ',
    note = excluded.note,
    total_fine_vnd = 0;
end;
$function$;

-- =====================================================================
-- 5. CẬP NHẬT get_open_session() (BẢO TOÀN 100% PAYLOAD FRZ-001)
-- =====================================================================
create or replace function public.get_open_session()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_res jsonb;
begin
  perform public.ensure_auto_session();

  select jsonb_build_object(
    'id', s.id,
    'session_name', s.session_name,
    'duration_min', s.duration_min,
    'warn_before_min', s.warn_before_min,
    'started_at', s.started_at,
    'qr_token', s.qr_token,
    'qr_born_at', s.qr_born_at,
    'phase', coalesce(s.phase, 'checkin'),
    'is_auto', coalesce(s.is_auto, false),
    'shift_code', s.shift_code,
    'shift_start_at', s.shift_start_at,
    'checkout_start_at', s.checkout_start_at,
    'checkout_end_at', s.checkout_end_at,
    'camera', public.get_camera_endpoint('lh-navix-cam'),
    'last_checkin', (
      select jsonb_build_object(
        'id', e.event_id::text,
        'event_id', e.event_id::text,
        'name', a.full_name,
        'mssv', e.mssv,
        'avatar', coalesce(st.avatar, '')
      )
      from public.kiosk_checkin_display_events e
      join public.attendance a on a.session_id = e.session_id and a.mssv = e.mssv
      left join public.students st on st.mssv = e.mssv
      where e.session_id = s.id
        and e.event_at >= now() - interval '20 seconds'
        and a.status in ('có mặt', 'đi muộn')
        and nullif(btrim(a.full_name), '') is not null
      limit 1
    )
  )
  into v_res
  from public.sessions s
  where s.is_open
    and (
      (s.checkout_end_at is not null and s.checkout_end_at > now())
      or (s.checkout_end_at is null and (s.duration_min is null or s.started_at + s.duration_min * interval '1 minute' > now()))
    )
  order by s.started_at desc
  limit 1;

  return v_res;
end;
$function$;

grant execute on function public.get_open_session() to anon, authenticated, service_role;

-- =====================================================================
-- 6. RPC CẤU HÌNH TỰ ĐỘNG MỞ PHIÊN CHO ADMIN
-- =====================================================================
create or replace function public.get_auto_session_settings()
returns jsonb
language sql
security definer
set search_path to 'public', 'pg_temp'
as $function$
  select jsonb_build_object(
    'ok', true,
    'enabled', enabled,
    'early_open_min', early_open_min,
    'evening_checkout_close_time', evening_checkout_close_time,
    'updated_at', updated_at
  )
  from public.auto_session_settings
  where id = true;
$function$;

create or replace function public.admin_update_auto_session_settings(
  p_enabled boolean,
  p_early_open_min integer,
  p_evening_checkout_close_time text default '21:30'
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_early integer := coalesce(p_early_open_min, 15);
  v_close text := btrim(coalesce(p_evening_checkout_close_time, '21:30'));
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;

  if v_early < 0 or v_early > 60 then
    return jsonb_build_object('ok', false, 'message', 'Thời gian mở sớm phải từ 0 đến 60 phút.');
  end if;

  if v_close !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    return jsonb_build_object('ok', false, 'message', 'Giờ đóng checkout ca tối không hợp lệ (HH:MM).');
  end if;

  insert into public.auto_session_settings(id, enabled, early_open_min, evening_checkout_close_time, updated_at)
  values (true, coalesce(p_enabled, true), v_early, v_close, now())
  on conflict (id) do update set
    enabled = excluded.enabled,
    early_open_min = excluded.early_open_min,
    evening_checkout_close_time = excluded.evening_checkout_close_time,
    updated_at = now();

  perform public.ensure_auto_session();

  return jsonb_build_object(
    'ok', true,
    'enabled', coalesce(p_enabled, true),
    'early_open_min', v_early,
    'evening_checkout_close_time', v_close
  );
end;
$function$;

grant execute on function public.get_auto_session_settings() to anon, authenticated, service_role;
grant execute on function public.admin_update_auto_session_settings(boolean, integer, text) to authenticated, service_role;

-- =====================================================================
-- 7. KHÓA THIẾT BỊ 1 MÁY = 1 TÀI KHOẢN
-- =====================================================================
create or replace function public.bind_or_verify_device(p_device_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_uid uuid := auth.uid();
  v_dev text := left(btrim(coalesce(p_device_id, '')), 120);
  v_prof record;
  v_other record;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'NO_AUTH', 'message', 'Chưa đăng nhập.');
  end if;

  -- Admin không bị khóa 1 thiết bị để quản trị linh hoạt
  if public.is_admin() then
    return jsonb_build_object('ok', true, 'is_admin', true);
  end if;

  if v_dev = '' then
    return jsonb_build_object('ok', false, 'code', 'NO_DEVICE_ID', 'message', 'Không xác định được mã thiết bị.');
  end if;

  select user_id, mssv, full_name, locked_device_id into v_prof
  from public.profiles
  where user_id = v_uid;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_PROFILE', 'message', 'Tài khoản chưa có hồ sơ sinh viên.');
  end if;

  -- Nếu tài khoản đã khóa với thiết bị khác
  if v_prof.locked_device_id is not null and btrim(v_prof.locked_device_id) <> '' and v_prof.locked_device_id <> v_dev then
    return jsonb_build_object(
      'ok', false,
      'code', 'ACCOUNT_BOUND_OTHER_DEVICE',
      'message', 'Tài khoản ' || coalesce(v_prof.mssv, '') || ' đã được khóa cố định trên thiết bị khác. Nếu đổi máy, liên hệ Admin để gỡ khóa.'
    );
  end if;

  -- Kiểm tra thiết bị này đã bị gắn cho tài khoản khác chưa
  select mssv, full_name into v_other
  from public.profiles
  where locked_device_id = v_dev
    and user_id <> v_uid
  limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'code', 'DEVICE_BOUND_OTHER',
      'message', 'Thiết bị này đã khóa cố định cho tài khoản ' || coalesce(v_other.mssv, 'khác') || '. Mỗi máy chỉ được dùng 1 tài khoản!'
    );
  end if;

  -- Nếu tài khoản chưa gắn thiết bị -> gắn ngay lần đầu
  if v_prof.locked_device_id is null or btrim(v_prof.locked_device_id) = '' then
    update public.profiles
    set locked_device_id = v_dev,
        device_locked_at = now()
    where user_id = v_uid;
  end if;

  return jsonb_build_object('ok', true, 'is_admin', false, 'locked_device_id', v_dev);
exception when unique_violation then
  return jsonb_build_object(
    'ok', false,
    'code', 'DEVICE_BOUND_OTHER',
    'message', 'Thiết bị này đã khóa cố định cho tài khoản khác. Mỗi máy chỉ được dùng 1 tài khoản!'
  );
end;
$function$;

create or replace function public.admin_unlock_student_device(p_mssv text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;
  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'message', 'Thiếu MSSV.');
  end if;

  update public.profiles
  set locked_device_id = null,
      device_locked_at = null
  where upper(btrim(mssv)) = upper(v_mssv);

  return jsonb_build_object('ok', true, 'mssv', v_mssv, 'message', 'Đã gỡ khóa thiết bị cho ' || v_mssv);
end;
$function$;

create or replace function public.admin_get_device_locks()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_locks jsonb;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'message', 'Không có quyền.');
  end if;

  select coalesce(jsonb_object_agg(
    mssv,
    jsonb_build_object(
      'locked', (locked_device_id is not null and btrim(locked_device_id) <> ''),
      'device_locked_at', device_locked_at
    )
  ), '{}'::jsonb)
  into v_locks
  from public.profiles
  where nullif(btrim(mssv), '') is not null;

  return jsonb_build_object('ok', true, 'locks', v_locks);
end;
$function$;

grant execute on function public.bind_or_verify_device(text) to authenticated, service_role;
grant execute on function public.admin_unlock_student_device(text) to authenticated, service_role;
grant execute on function public.admin_get_device_locks() to authenticated, service_role;

-- =====================================================================
-- 8. CẬP NHẬT submit_attendance (CHECK-IN + CHECKOUT + TÍNH PHẠT + KHÓA MÁY)
-- =====================================================================
create or replace function public.submit_attendance(
  p_session_id text,
  p_token text,
  p_mssv text,
  p_category text,
  p_note text,
  p_device_id text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_uid uuid := auth.uid();
  s public.sessions%rowtype;
  v_mssv text;
  v_name text;
  v_att public.attendance%rowtype;
  v_cat text := left(btrim(coalesce(p_category, '')), 60);
  v_note text := left(btrim(coalesce(p_note, '')), 200);
  v_dev text := btrim(coalesce(p_device_id, ''));
  v_sub text;
  v_room text;
  v_late_min int := 30;
  v_final_status text := 'có mặt';
  v_late_diff_min int := 0;
  v_late_fine int := 0;
  v_dev_check jsonb;
  v_is_checkout boolean := false;
  v_base_deadline timestamptz;
  v_now timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'NO_AUTH', 'message', 'Vui lòng đăng nhập trước khi điểm danh.');
  end if;

  if p_token is null or length(p_token) < 20 or v_dev = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu thông tin điểm danh.');
  end if;

  -- Khóa 1 máy = 1 tài khoản
  v_dev_check := public.bind_or_verify_device(v_dev);
  if coalesce((v_dev_check->>'ok')::boolean, false) = false then
    return v_dev_check;
  end if;

  select btrim(mssv) into v_mssv from public.profiles where user_id = v_uid;
  if v_mssv is null or v_mssv = '' then
    v_mssv := btrim(coalesce(p_mssv, ''));
  end if;
  if v_mssv is null or v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'NO_MSSV', 'message', 'Tài khoản chưa liên kết MSSV.');
  end if;

  -- Đồng bộ trạng thái auto session trước khi kiểm tra
  perform public.ensure_auto_session();

  select * into s from public.sessions where id::text = btrim(p_session_id);
  if not found or not s.is_open
     or (s.checkout_end_at is not null and s.checkout_end_at <= v_now)
     or (s.checkout_end_at is null and s.duration_min is not null and s.started_at + s.duration_min * interval '1 minute' <= v_now) then
    return jsonb_build_object('ok', false, 'code', 'SESSION_CLOSED', 'message', 'Phiên đã đóng hoặc hết giờ.');
  end if;

  if s.qr_token <> p_token then
    return jsonb_build_object('ok', false, 'code', 'TOKEN_INVALID', 'message', 'Mã QR không còn hiệu lực. Vui lòng quét mã mới.');
  end if;

  select name into v_name from public.students where mssv = v_mssv;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_IN_CLASS', 'message', 'MSSV không có trong danh sách lớp.');
  end if;

  v_is_checkout := (coalesce(s.phase, 'checkin') = 'checkout')
                   or (s.checkout_start_at is not null and v_now >= s.checkout_start_at);

  -- ========== NHÁNH CHECKOUT ==========
  if v_is_checkout then
    select * into v_att from public.attendance where session_id = s.id and mssv = v_mssv;
    if not found or v_att.status not in ('có mặt', 'đi muộn') then
      return jsonb_build_object(
        'ok', false,
        'code', 'CHECKOUT_NO_CHECKIN',
        'message', 'Bạn chưa điểm danh đầu ca này nên không thể quét Checkout.'
      );
    end if;

    if v_att.checked_out_at is not null then
      perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
      return jsonb_build_object(
        'ok', false,
        'code', 'ALREADY_CHECKED_OUT',
        'phase', 'checkout',
        'message', 'Bạn đã quét Checkout ca này lúc ' || to_char(v_att.checked_out_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI') || ' rồi.',
        'checked_out_at', v_att.checked_out_at,
        'late_minutes', coalesce(v_att.late_minutes, 0),
        'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
        'early_leave_fine_vnd', 0,
        'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0)
      );
    end if;

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when coalesce(note, '') = '' then 'Checkout lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(note || ' · Checkout ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
        end
    where id = v_att.id;

    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
    return jsonb_build_object(
      'ok', true,
      'code', 'CHECKOUT_OK',
      'phase', 'checkout',
      'name', v_name,
      'mssv', v_mssv,
      'session_id', s.id,
      'status', v_att.status,
      'checked_out_at', v_now,
      'late_minutes', coalesce(v_att.late_minutes, 0),
      'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
      'early_leave_fine_vnd', 0,
      'total_fine_vnd', least(100000, coalesce(v_att.late_fine_vnd, 0))
    );
  end if;

  -- ========== NHÁNH CHECK-IN ==========
  if v_cat = '' then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Vui lòng chọn Lĩnh vực.');
  end if;

  select subject_name, room_name into v_sub, v_room
  from public.student_schedules
  where mssv = v_mssv
    and v_now >= start_time and v_now <= end_time
    and coalesce(tinh_trang, 0) not in (1, 2)
  order by start_time limit 1;

  if v_sub is not null and v_note = '' then
    v_note := 'Trùng lịch: ' || v_sub || coalesce(' (' || v_room || ')', '');
  end if;

  -- Tính đi trễ & tiền phạt theo quy định trong ảnh:
  -- Phiên tự động: mốc đúng giờ là shift_start_at (08:00 / 13:30 / 17:30); trễ 1-30p = 1k/phút; >30p = 50k.
  -- Phiên mở tay: mốc đúng giờ là started_at + warn_before_min; trễ 1-30p = 1k/phút; >30p = 50k.
  if s.shift_start_at is not null then
    v_base_deadline := s.shift_start_at;
  else
    v_late_min := greatest(1, coalesce(s.warn_before_min, 30));
    v_base_deadline := s.started_at + (v_late_min * interval '1 minute');
  end if;

  if v_now > v_base_deadline then
    v_final_status := 'đi muộn';
    v_late_diff_min := greatest(1, ceil(extract(epoch from (v_now - v_base_deadline)) / 60.0)::int);
    v_late_fine := public.calculate_late_fine_vnd(v_late_diff_min);
    if v_note = '' then
      v_note := 'Trễ +' || v_late_diff_min::text || 'p (Phạt ' || to_char(v_late_fine, 'FM999,999') || 'đ)';
    end if;
  else
    v_final_status := 'có mặt';
    v_late_diff_min := 0;
    v_late_fine := 0;
  end if;

  select * into v_att from public.attendance where session_id = s.id and mssv = v_mssv;
  if found then
    if v_att.status in ('có mặt', 'đi muộn') then
      perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
      return jsonb_build_object(
        'ok', false,
        'code', 'ALREADY',
        'phase', 'checkin',
        'message', 'Bạn đã điểm danh phiên này rồi.',
        'late_minutes', coalesce(v_att.late_minutes, 0),
        'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0),
        'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0)
      );
    end if;

    update public.attendance
    set status = v_final_status,
        category = v_cat,
        note = v_note,
        device_id = v_dev,
        late_minutes = v_late_diff_min,
        late_fine_vnd = v_late_fine,
        absent_fine_vnd = 0,
        total_fine_vnd = v_late_fine,
        created_at = v_now
    where session_id = s.id and mssv = v_mssv;

    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
    return jsonb_build_object(
      'ok', true,
      'code', 'OK',
      'phase', 'checkin',
      'name', v_name,
      'mssv', v_mssv,
      'session_id', s.id,
      'status', v_final_status,
      'late_minutes', v_late_diff_min,
      'late_fine_vnd', v_late_fine,
      'total_fine_vnd', v_late_fine,
      'checkout_start_at', s.checkout_start_at,
      'checkout_end_at', s.checkout_end_at
    );
  end if;

  if exists(select 1 from public.attendance where session_id = s.id and device_id = v_dev and mssv <> v_mssv) then
    return jsonb_build_object('ok', false, 'code', 'DEVICE_USED', 'message', 'Thiết bị này đã điểm danh cho sinh viên khác.');
  end if;

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note, device_id,
    late_minutes, late_fine_vnd, total_fine_vnd
  )
  values(
    s.id, v_mssv, v_name, v_final_status, v_cat, v_note, v_dev,
    v_late_diff_min, v_late_fine, v_late_fine
  );

  perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
  return jsonb_build_object(
    'ok', true,
    'code', 'OK',
    'phase', 'checkin',
    'name', v_name,
    'mssv', v_mssv,
    'session_id', s.id,
    'status', v_final_status,
    'late_minutes', v_late_diff_min,
    'late_fine_vnd', v_late_fine,
    'total_fine_vnd', v_late_fine,
    'checkout_start_at', s.checkout_start_at,
    'checkout_end_at', s.checkout_end_at
  );
exception when unique_violation then
  if s.id is not null and v_mssv is not null and exists (
    select 1 from public.attendance
    where session_id = s.id and mssv = v_mssv and status in ('có mặt', 'đi muộn')
  ) then
    perform public.emit_kiosk_checkin_display_event(s.id, v_mssv);
  end if;
  return jsonb_build_object('ok', false, 'code', 'ALREADY', 'message', 'Bạn đã điểm danh phiên này rồi.');
end;
$function$;

-- =====================================================================
-- 9. CẬP NHẬT admin_close_session ĐỂ DÙNG finalize_session_penalties
-- =====================================================================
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

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;

  v_sid := v_session.id;
  if v_sid is not null then
    perform public.finalize_session_penalties(v_sid);
  end if;

  update public.sessions set is_open = false where is_open = true;
  return jsonb_build_object('ok', true);
end;
$function$;

-- =====================================================================
-- 10. CẬP NHẬT kiosk_record_face_checkin ĐỒNG BỘ TÍNH PHẠT & CHECKOUT
-- =====================================================================
create or replace function public.kiosk_record_face_checkin(
  p_session_id text,
  p_mssv text,
  p_note text default 'Camera ESP32 điểm danh AI'::text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_mssv text := btrim(coalesce(p_mssv, ''));
  v_session public.sessions%rowtype;
  v_sid uuid;
  v_name text;
  v_att public.attendance%rowtype;
  v_final_status text;
  v_late_diff_min int := 0;
  v_late_fine int := 0;
  v_warn int;
  v_note text;
  v_base_deadline timestamptz;
  v_now timestamptz := now();
  v_is_checkout boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Chỉ quản trị viên đã đăng nhập mới được điểm danh bằng khuôn mặt.');
  end if;
  if v_mssv = '' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_MSSV', 'message', 'MSSV không hợp lệ.');
  end if;

  select name into v_name from public.students where mssv = v_mssv;
  if v_name is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy sinh viên có MSSV: ' || v_mssv);
  end if;

  perform public.ensure_auto_session();

  if p_session_id is not null and btrim(p_session_id) <> '' then
    select * into v_session from public.sessions where id::text = btrim(p_session_id);
  else
    select * into v_session from public.sessions where is_open = true order by started_at desc limit 1;
  end if;
  if v_session.id is null or not v_session.is_open then
    return jsonb_build_object('ok', false, 'code', 'NO_SESSION', 'message', 'Chưa có phiên điểm danh nào đang mở.');
  end if;

  v_sid := v_session.id;
  v_is_checkout := (coalesce(v_session.phase, 'checkin') = 'checkout')
                   or (v_session.checkout_start_at is not null and v_now >= v_session.checkout_start_at);

  select * into v_att from public.attendance where session_id = v_sid and mssv = v_mssv;

  if v_is_checkout then
    if not found or v_att.status not in ('có mặt', 'đi muộn') then
      return jsonb_build_object('ok', false, 'code', 'CHECKOUT_NO_CHECKIN', 'message', v_name || ' chưa điểm danh đầu ca.');
    end if;
    if v_att.checked_out_at is not null then
      perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
      return jsonb_build_object('ok', true, 'code', 'ALREADY_CHECKED_OUT', 'phase', 'checkout', 'name', v_name, 'mssv', v_mssv, 'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0));
    end if;

    update public.attendance
    set checked_out_at = v_now,
        early_leave = false,
        early_leave_fine_vnd = 0,
        total_fine_vnd = least(100000, coalesce(late_fine_vnd, 0)),
        note = case
          when coalesce(note, '') = '' then 'Checkout AI lúc ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI')
          else left(note || ' · Checkout AI ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'), 200)
        end
    where id = v_att.id;

    perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
    return jsonb_build_object('ok', true, 'code', 'CHECKOUT_OK', 'phase', 'checkout', 'name', v_name, 'mssv', v_mssv, 'total_fine_vnd', least(100000, coalesce(v_att.late_fine_vnd, 0)));
  end if;

  if found then
    if v_att.status = 'vắng có phép' then
      return jsonb_build_object('ok', true, 'code', 'EXCUSED_PRESERVED', 'name', v_name, 'mssv', v_mssv, 'status', 'vắng có phép', 'message', 'Giữ nguyên trạng thái Vắng có phép.');
    end if;
    if v_att.status in ('có mặt', 'đi muộn') then
      perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
      return jsonb_build_object('ok', true, 'code', 'ALREADY', 'name', v_name, 'mssv', v_mssv, 'status', v_att.status, 'late_fine_vnd', coalesce(v_att.late_fine_vnd, 0), 'total_fine_vnd', coalesce(v_att.total_fine_vnd, 0));
    end if;
  end if;

  if v_session.shift_start_at is not null then
    v_base_deadline := v_session.shift_start_at;
  else
    v_warn := greatest(1, coalesce(v_session.warn_before_min, 30));
    v_base_deadline := v_session.started_at + (v_warn * interval '1 minute');
  end if;

  if v_now > v_base_deadline then
    v_final_status := 'đi muộn';
    v_late_diff_min := greatest(1, ceil(extract(epoch from (v_now - v_base_deadline)) / 60.0)::int);
    v_late_fine := public.calculate_late_fine_vnd(v_late_diff_min);
    v_note := 'Camera ESP32 · Trễ +' || v_late_diff_min::text || 'p (Phạt ' || to_char(v_late_fine, 'FM999,999') || 'đ)';
  else
    v_final_status := 'có mặt';
    v_late_diff_min := 0;
    v_late_fine := 0;
    v_note := coalesce(nullif(btrim(p_note), ''), 'Camera ESP32 điểm danh AI');
  end if;

  insert into public.attendance(
    session_id, mssv, full_name, status, category, note,
    late_minutes, late_fine_vnd, total_fine_vnd, created_at
  )
  values(
    v_sid, v_mssv, v_name, v_final_status, 'Quét mặt', v_note,
    v_late_diff_min, v_late_fine, v_late_fine, v_now
  )
  on conflict (session_id, mssv) do update set
    status = excluded.status,
    category = excluded.category,
    note = excluded.note,
    late_minutes = excluded.late_minutes,
    late_fine_vnd = excluded.late_fine_vnd,
    absent_fine_vnd = 0,
    total_fine_vnd = excluded.total_fine_vnd,
    created_at = v_now;

  perform public.emit_kiosk_checkin_display_event(v_sid, v_mssv);
  return jsonb_build_object(
    'ok', true,
    'code', 'OK',
    'phase', 'checkin',
    'name', v_name,
    'mssv', v_mssv,
    'status', v_final_status,
    'late_minutes', v_late_diff_min,
    'late_fine_vnd', v_late_fine,
    'total_fine_vnd', v_late_fine
  );
end;
$function$;

notify pgrst, 'reload schema';
commit;
