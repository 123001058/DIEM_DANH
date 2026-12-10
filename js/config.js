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

// Chỉ cho phép sinh viên dùng trình duyệt Chrome hoặc Safari (chặn Zalo/FB in-app & trình duyệt phụ)
function checkAllowedStudentBrowser(uaOverride) {
  const ua = String(uaOverride || (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  const isInApp = /Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|BytedanceWebview|;\s*wv\)/i.test(ua);
  if (isInApp) {
    return {
      ok: false,
      code: 'IN_APP_BROWSER',
      message: 'Không dùng trình duyệt trong Zalo/Messenger/Facebook. Vui lòng bấm mở bằng trình duyệt Chrome hoặc Safari.'
    };
  }
  const isBlockedOther = /Edg\/|EdgA\/|EdgiOS\/|OPR\/|Opera|Firefox|FxiOS|CocCoc|coc_coc|SamsungBrowser|UCBrowser|MiuiBrowser|YaBrowser|DuckDuckGo|Vivaldi/i.test(ua);
  if (isBlockedOther) {
    return {
      ok: false,
      code: 'UNSUPPORTED_BROWSER',
      message: 'Hệ thống chỉ hỗ trợ trình duyệt Chrome hoặc Safari cho sinh viên. Vui lòng chuyển sang Chrome/Safari.'
    };
  }
  const isChrome = /Chrome\/|CriOS\//i.test(ua);
  const isSafari = /Safari\//i.test(ua) && /AppleWebKit/i.test(ua) && !isChrome;
  if (!isChrome && !isSafari) {
    return {
      ok: false,
      code: 'UNSUPPORTED_BROWSER',
      message: 'Hệ thống chỉ hỗ trợ trình duyệt Chrome hoặc Safari cho sinh viên. Vui lòng mở bằng Chrome hoặc Safari.'
    };
  }
  return { ok: true, browser: isChrome ? 'Chrome' : 'Safari' };
}

// Phát hiện chế độ Ẩn danh (Incognito / Private Mode) trên Chrome & Safari
async function detectPrivateBrowsingMode() {
  try {
    const testKey = '__lh_priv_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
  } catch (e) {
    return true;
  }

  try {
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      const quota = Number(est?.quota || 0);
      // Chrome/Safari chế độ ẩn danh giới hạn storage quota thấp bất thường (< 150 MB)
      if (quota > 0 && quota < 150 * 1024 * 1024) {
        return true;
      }
    }
  } catch (e) {}

  return false;
}

async function checkStudentBrowserCompliance() {
  const b = checkAllowedStudentBrowser();
  if (!b.ok) return b;
  const isPrivate = await detectPrivateBrowsingMode();
  if (isPrivate) {
    return {
      ok: false,
      code: 'PRIVATE_MODE',
      message: 'Không cho phép đăng nhập ở chế độ Ẩn danh (Incognito / Private). Vui lòng mở tab Chrome hoặc Safari thường.'
    };
  }
  return { ok: true, browser: b.browser };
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

// Chuẩn hóa ngày YYYY-MM-DD theo múi giờ Việt Nam (Asia/Ho_Chi_Minh),
// tránh lệch ngày theo UTC khi xuất Excel hoặc kiểm tra ca sáng sớm (< 07:00 VN).
function getVnDateKey(input) {
  const d = input ? new Date(input) : new Date();
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
}

// Đồng bộ độ lệch đồng hồ giữa thiết bị client và server Supabase (bù trễ/nhanh đồng hồ máy).
let _serverClockOffsetMs = 0;
let _lastServerClockSyncMs = 0;

async function syncServerClock(force = false) {
  const now = Date.now();
  if (!force && _lastServerClockSyncMs && (now - _lastServerClockSyncMs) < 60000) {
    return _serverClockOffsetMs;
  }
  if (!window.supabase || typeof window.supabase.rpc !== 'function') {
    return _serverClockOffsetMs;
  }
  try {
    const t0 = Date.now();
    const { data, error } = await window.supabase.rpc('get_server_time');
    const t1 = Date.now();
    if (!error && data) {
      const serverMs = new Date(data).getTime();
      if (Number.isFinite(serverMs)) {
        const midpoint = Math.round((t0 + t1) / 2);
        _serverClockOffsetMs = serverMs - midpoint;
        _lastServerClockSyncMs = t1;
      }
    }
  } catch (e) {}
  return _serverClockOffsetMs;
}

function getServerNowMs() {
  return Date.now() + _serverClockOffsetMs;
}

if (typeof window !== 'undefined') {
  window.getVnDateKey = getVnDateKey;
  window.syncServerClock = syncServerClock;
  window.getServerNowMs = getServerNowMs;
  setTimeout(() => { syncServerClock().catch(() => {}); }, 250);
}
