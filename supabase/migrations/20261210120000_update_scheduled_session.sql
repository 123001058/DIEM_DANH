-- Migration: 20261210120000_update_scheduled_session.sql
-- Mô tả:
--   Bổ sung RPC public.admin_update_scheduled_session(...) cho phép Admin chỉnh sửa
--   lịch hẹn phiên tự động đã tạo (trạng thái 'scheduled' hoặc đang chạy 'opened'),
--   kiểm tra trùng lịch loại trừ chính bản ghi đang sửa và đồng bộ phiên đang mở nếu có.

begin;

create or replace function public.admin_update_scheduled_session(
  p_id uuid,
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
  v_row public.scheduled_sessions%rowtype;
  v_overlap record;
  v_item public.scheduled_sessions%rowtype;
  v_session_is_open boolean := false;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Không có quyền.');
  end if;

  if p_id is null then
    return jsonb_build_object('ok', false, 'code', 'BAD_INPUT', 'message', 'Thiếu ID lịch phiên cần sửa.');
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

  -- Đồng bộ trước để phản ánh đúng trạng thái hiện hành
  perform public.sync_scheduled_sessions();

  select * into v_row from public.scheduled_sessions where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Không tìm thấy lịch phiên.');
  end if;

  if v_row.status in ('closed', 'cancelled') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Không thể chỉnh sửa lịch đã đóng hoặc đã hủy.');
  end if;

  if v_row.status = 'opened' then
    select coalesce(s.is_open, false) into v_session_is_open
    from public.sessions s
    where s.id = v_row.opened_session_id;

    if not coalesce(v_session_is_open, false) then
      return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Phiên của lịch này đã đóng, không thể chỉnh sửa.');
    end if;
  end if;

  select id, session_name, open_at, close_at into v_overlap
  from public.scheduled_sessions
  where id <> p_id
    and status in ('scheduled', 'opened')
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

  update public.scheduled_sessions
  set session_name = v_name,
      shift_code = v_shift_code,
      open_at = p_open_at,
      shift_start_at = p_shift_start_at,
      checkout_start_at = p_checkout_start_at,
      close_at = p_close_at
  where id = p_id;

  -- Nếu lịch đang chạy -> đồng bộ ngay tên & các mốc thời gian sang phiên đang mở
  if v_row.status = 'opened' and v_row.opened_session_id is not null then
    update public.sessions
    set session_name = v_name,
        shift_code = v_shift_code,
        shift_date = (p_shift_start_at at time zone 'Asia/Ho_Chi_Minh')::date,
        shift_start_at = p_shift_start_at,
        checkout_start_at = p_checkout_start_at,
        checkout_end_at = p_close_at,
        duration_min = greatest(1, ceil(extract(epoch from (p_close_at - started_at)) / 60.0)::int)
    where id = v_row.opened_session_id
      and is_open = true;
  end if;

  perform public.sync_scheduled_sessions();

  select * into v_item from public.scheduled_sessions where id = p_id;

  return jsonb_build_object(
    'ok', true,
    'id', v_item.id,
    'item', to_jsonb(v_item)
  );
end;
$function$;

revoke all on function public.admin_update_scheduled_session(uuid, text, text, timestamptz, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_update_scheduled_session(uuid, text, text, timestamptz, timestamptz, timestamptz, timestamptz) to authenticated, service_role;

notify pgrst, 'reload schema';
commit;
