-- Migration: 20261210123000_fix_reopen_and_phase_qr_expiry.sql
-- Mô tả:
--   1. Sửa admin_reopen_session(p_session_id): tự động gia hạn checkout_end_at thêm 60 phút
--      khi mở lại phiên đã quá thời lượng gốc, để get_open_session() & submit_attendance()
--      nhận phiên ngay lập tức (không giữ nguyên trạng thái hết giờ).
--   2. Sửa admin_set_session_phase(p_session_id, p_phase): khi Admin chủ động bật mã Checkout
--      hoặc quay lại Check-in trên phiên đang is_open = true nhưng đã quá duration_min / checkout_end_at,
--      tự gia hạn checkout_end_at = now() + 60 phút để mã QR Check-in/Checkout hiển thị và quét được.
--   3. Khôi phục hạn checkout_end_at cho phiên đang mở ở pha checkout vừa bật gần đây nhưng thiếu checkout_end_at.

begin;

create or replace function public.admin_reopen_session(p_session_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_session public.sessions%rowtype;
  v_now timestamptz := now();
  v_token text;
  v_email text := coalesce(auth.jwt()->>'email', 'Admin');
  v_new_co_end timestamptz;
  v_is_expired boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  select * into v_session
  from public.sessions
  where id::text = btrim(coalesce(p_session_id, ''));

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy phiên.');
  end if;

  perform pg_advisory_xact_lock(748291045);

  update public.sessions
  set is_open = false
  where is_open = true
    and id <> v_session.id;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  v_is_expired := (
    (v_session.checkout_end_at is not null and v_session.checkout_end_at <= v_now + interval '15 minutes')
    or (
      v_session.checkout_end_at is null
      and v_session.duration_min is not null
      and v_session.started_at + v_session.duration_min * interval '1 minute' <= v_now + interval '15 minutes'
    )
  );

  if v_is_expired then
    v_new_co_end := v_now + interval '60 minutes';
  else
    v_new_co_end := v_session.checkout_end_at;
  end if;

  update public.sessions
  set is_open = true,
      qr_token = v_token,
      qr_born_at = v_now,
      checkout_end_at = v_new_co_end
  where id = v_session.id;

  insert into public.attendance_audit_logs(
    session_id, mssv, student_name, old_status, new_status, changed_by, reason, changed_at
  )
  values (
    v_session.id, 'SYSTEM', 'Phiên điểm danh', 'closed', 'active', v_email,
    'Admin mở lại phiên đã đóng', v_now
  );

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'qr_token', v_token,
    'qr_born_at', v_now,
    'checkout_end_at', v_new_co_end
  );
end;
$function$;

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
  v_new_co_end timestamptz;
  v_is_expired boolean := false;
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

  v_is_expired := (
    (v_session.checkout_end_at is not null and v_session.checkout_end_at <= v_now)
    or (
      v_session.checkout_end_at is null
      and v_session.duration_min is not null
      and v_session.started_at + v_session.duration_min * interval '1 minute' <= v_now
    )
  );

  if v_is_expired then
    v_new_co_end := v_now + interval '60 minutes';
  else
    v_new_co_end := v_session.checkout_end_at;
  end if;

  update public.sessions
  set phase = v_phase,
      qr_token = v_token,
      qr_born_at = v_now,
      checkout_start_at = v_new_co_start,
      checkout_end_at = v_new_co_end
  where id = v_session.id;

  return jsonb_build_object(
    'ok', true,
    'session_id', v_session.id,
    'phase', v_phase,
    'qr_token', v_token,
    'qr_born_at', v_now,
    'checkout_start_at', v_new_co_start,
    'checkout_end_at', v_new_co_end
  );
end;
$function$;

-- Gia hạn 60 phút cho phiên đang is_open = true và vừa bật pha checkout gần đây nhưng đã quá duration_min gốc
update public.sessions
set checkout_end_at = now() + interval '60 minutes'
where is_open = true
  and phase = 'checkout'
  and checkout_end_at is null
  and checkout_start_at is not null
  and checkout_start_at >= now() - interval '2 hours'
  and duration_min is not null
  and started_at + duration_min * interval '1 minute' <= now();

revoke all on function public.admin_reopen_session(text) from public, anon;
grant execute on function public.admin_reopen_session(text) to authenticated, service_role;

revoke all on function public.admin_set_session_phase(text, text) from public, anon;
grant execute on function public.admin_set_session_phase(text, text) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
