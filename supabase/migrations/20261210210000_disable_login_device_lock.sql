-- Migration: 20261210210000_disable_login_device_lock.sql
-- Bỏ khóa thiết bị khi đăng nhập ở web/trình duyệt khác:
-- 1) Gỡ toàn bộ locked_device_id đang lưu trên profiles.
-- 2) Cập nhật bind_or_verify_device() luôn trả ok = true để tương thích ngược cả với trình duyệt còn cache cũ.

BEGIN;

UPDATE public.profiles
SET locked_device_id = NULL,
    device_locked_at = NULL
WHERE locked_device_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.bind_or_verify_device(p_device_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED', 'message', 'Chưa đăng nhập.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'disabled', true,
    'message', 'Đã tắt khóa thiết bị khi đăng nhập.'
  );
END;
$$;

COMMIT;
