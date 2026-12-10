// 1. Cấu hình Supabase
const CONFIG = {
    SUPABASE_URL: 'https://nhjkpknhybenkxwadvzv.supabase.co',
    SUPABASE_KEY: 'sb_publishable_h1nRwciz_rOgnD88ZCnkIw_v0Czf1L8',
    CATEGORIES: ['Thiết kế', 'Cơ khí', 'Điện', 'Lập trình'],
    // Supabase Auth đăng nhập bằng email. Form chỉ hiện "Tên đăng nhập",
    // app tự ghép hậu tố này -> email nội bộ.
    AUTH_EMAIL_SUFFIX: '@sv.local',
};

// 2. Khởi tạo client Supabase (Sử dụng thư viện từ CDN)
const _supabaseLib = window.supabase;
const supabaseClient = _supabaseLib.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
// Gán lại biến toàn cục để các file khác gọi là 'supabase' cho tiện
window.supabase = supabaseClient;
// Đảm bảo gọi window.supabase.createClient(...) không bị lỗi is not a function
window.supabase.createClient = function(...args) {
  return _supabaseLib.createClient(...args);
};

// Mã định danh thiết bị bền vững cho cơ chế khóa 1 máy = 1 tài khoản
function getOrCreateDeviceId() {
  const KEY = 'device_id';
  let id = '';
  try { id = localStorage.getItem(KEY) || ''; } catch (e) {}
  if (!id) {
    try {
      const m = document.cookie.match(/(?:^|;\s*)lh_device_id=([^;]+)/);
      if (m) id = decodeURIComponent(m[1]);
    } catch (e) {}
  }
  if (!id) {
    id = 'dev_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  try { localStorage.setItem(KEY, id); } catch (e) {}
  try {
    document.cookie = 'lh_device_id=' + encodeURIComponent(id) + '; path=/; max-age=315360000; SameSite=Lax';
  } catch (e) {}
  return id;
}

function formatVnd(amount) {
  const n = Math.max(0, Math.round(Number(amount) || 0));
  return n.toLocaleString('vi-VN') + 'đ';
}

// Escape dữ liệu từ DB trước khi chèn vào innerHTML (chống XSS)
function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Escape an toàn khi chèn chuỗi vào tham số JS bên trong thuộc tính HTML
// (ví dụ onclick="fn('...')"). escapeHtml một mình không đủ vì trình duyệt
// giải mã entity trước khi JS nhận chuỗi.
function escapeJsAttr(v) {
  return escapeHtml(String(v ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r?\n/g, ' '));
}
