const AUTH_SUFFIX = window.CONFIG?.AUTH_EMAIL_SUFFIX || '@sv.local';

function openLogin() {
  document.getElementById('modalBg')?.classList.add('show');
  setTimeout(() => document.getElementById('mssvInput')?.focus(), 100);
}

function closeLogin() {
  document.getElementById('modalBg')?.classList.remove('show');
}

function openForgotPassword() {
  closeLogin();
  document.getElementById('forgotModal')?.classList.add('show');
  setTimeout(() => document.getElementById('forgotMssvInput')?.focus(), 100);
}

function closeForgotPassword() {
  document.getElementById('forgotModal')?.classList.remove('show');
  document.getElementById('forgotMssvInput').value = '';
  const errBox = document.getElementById('forgotErrBox');
  if (errBox) { errBox.style.display = 'none'; errBox.innerText = ''; }
}

async function submitForgotPassword() {
  const mssv = (document.getElementById('forgotMssvInput')?.value || '').trim();
  const errBox = document.getElementById('forgotErrBox');
  if (errBox) { errBox.style.display = 'none'; errBox.innerText = ''; }
  
  if (!mssv) {
    if (errBox) { errBox.innerText = 'Vui lòng nhập MSSV.'; errBox.style.display = 'block'; }
    return;
  }
  
  const btn = document.getElementById('btnForgot');
  if (btn) { btn.disabled = true; btn.innerText = 'Đang gửi...'; }
  
  try {
    const { data, error } = await supabase.rpc('request_password_reset', {
      p_mssv: mssv.toUpperCase()
    });
    if (error) throw error;
    if (!data?.ok) throw new Error(data?.message || 'Không gửi được yêu cầu.');

    alert('✅ ' + (data.message || 'Yêu cầu đã được gửi đến Admin.'));
    closeForgotPassword();
  } catch (e) {
    if (errBox) { errBox.innerText = e.message; errBox.style.display = 'block'; }
  } finally {
    if (btn) { btn.disabled = false; btn.innerText = 'Gửi yêu cầu'; }
  }
}


async function submitLogin() {
  const mssvInput = document.getElementById('mssvInput');
  const pwdInput = document.getElementById('pwdInput');
  const rawInput = (mssvInput?.value || '').trim();
  const pwd = pwdInput?.value || '';
  const err = document.getElementById('errBox');
  if (err) err.innerText = '';

  if (!rawInput || !pwd) {
    if (err) err.innerText = 'Vui lòng nhập tên đăng nhập và mật khẩu.';
    return;
  }

  const btn = document.getElementById('btnLogin');
  if (btn) {
    btn.disabled = true;
    btn.innerText = 'Đang đăng nhập...';
  }

  const account = rawInput.toLowerCase();
  const email = account.includes('@') ? account : account + AUTH_SUFFIX;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pwd });

    if (error) {
      const m = (error.message || '').toLowerCase();
      if (err) {
        err.innerText = m.includes('invalid') ? 'Sai tên đăng nhập hoặc mật khẩu.' :
          (error.message || 'Đăng nhập thất bại.');
      }
      return;
    }

    const { data: isAdm } = await supabase.rpc('is_admin');

    // Kiểm tra trình duyệt (chỉ Chrome/Safari thường, chặn ẩn danh) & khóa 1 máy = 1 tài khoản đối với sinh viên
    if (!isAdm) {
      if (typeof checkStudentBrowserCompliance === 'function') {
        const bCheck = await checkStudentBrowserCompliance();
        if (!bCheck.ok) {
          await supabase.auth.signOut();
          if (err) err.innerText = bCheck.message;
          return;
        }
      }
      const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : (localStorage.getItem('device_id') || '');
      const { data: devRes, error: devErr } = await supabase.rpc('bind_or_verify_device', { p_device_id: devId });
      if (devErr || !devRes?.ok) {
        await supabase.auth.signOut();
        if (err) {
          err.innerText = devRes?.message || devErr?.message || 'Thiết bị này không khớp với tài khoản đã khóa.';
        }
        return;
      }
    }

    try { 
      localStorage.removeItem('saved_creds'); 
      localStorage.setItem('saved_mssv', rawInput); 
    } catch (e) { }

    const qs = window.location.search || '';
    const hasQrParams = /[?&](t|s)=/.test(qs);
    location.href = (isAdm && !hasQrParams) ? 'admin.html' : ('checkin.html' + qs);
  } catch (e) {
    if (err) err.innerText = 'Lỗi hệ thống: ' + e.message;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = 'Đăng nhập';
    }
  }
}

async function autoLogin() {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data?.session) return;

    const { data: isAdm, error: admErr } = await supabase.rpc('is_admin');
    if (admErr) {
      // Lỗi mạng tạm thời: KHÔNG signOut, giữ nguyên phiên để lần sau không mất đăng nhập
      console.warn('[autoLogin] is_admin transient error:', admErr);
      return;
    }

    if (isAdm) {
      // Nếu Admin mở từ link quét QR (?t=... hoặc ?s=...) -> vào thẳng checkin.html để quét/checkout
      const qs = window.location.search || '';
      const hasQrParams = /[?&](t|s)=/.test(qs);
      location.replace(hasQrParams ? ('checkin.html' + qs) : 'admin.html');
      return;
    }

    if (typeof checkStudentBrowserCompliance === 'function') {
      const bCheck = await checkStudentBrowserCompliance();
      if (!bCheck.ok) {
        await supabase.auth.signOut();
        openLogin();
        const err = document.getElementById('errBox');
        if (err) err.innerText = bCheck.message;
        return;
      }
    }

    const devId = typeof getOrCreateDeviceId === 'function' ? getOrCreateDeviceId() : (localStorage.getItem('device_id') || '');
    const { data: devRes, error: devErr } = await supabase.rpc('bind_or_verify_device', { p_device_id: devId });
    if (devErr) {
      // Lỗi mạng tạm thời -> vẫn vào checkin.html, tuyệt đối không xóa session
      const qs = window.location.search || '';
      location.replace('checkin.html' + qs);
      return;
    }
    if (devRes?.ok) {
      const qs = window.location.search || '';
      location.replace('checkin.html' + qs);
      return;
    }
    if (devRes?.code === 'ACCOUNT_BOUND_OTHER_DEVICE' || devRes?.code === 'DEVICE_BOUND_OTHER') {
      await supabase.auth.signOut();
      openLogin();
      const err = document.getElementById('errBox');
      if (err) err.innerText = devRes.message || 'Thiết bị không khớp với tài khoản đã khóa.';
      return;
    }
    // Các trường hợp khác không rõ: vẫn giữ session và vào checkin.html
    const qs = window.location.search || '';
    location.replace('checkin.html' + qs);
  } catch (e) {
    console.warn('[autoLogin]', e);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  autoLogin();
  const m = document.getElementById('mssvInput');
  const p = document.getElementById('pwdInput');
  
  try {
    const savedMssv = localStorage.getItem('saved_mssv');
    if (savedMssv && m) {
      m.value = savedMssv;
    }
    // Cleanup old saved_creds
    localStorage.removeItem('saved_creds');
  } catch(e) {}

  m?.addEventListener('keydown', e => { if (e.key === 'Enter') p?.focus(); });
  p?.addEventListener('keydown', e => { if (e.key === 'Enter') submitLogin(); });
});