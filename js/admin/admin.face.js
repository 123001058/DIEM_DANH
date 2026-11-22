/* =====================================================================
   LH-NaviX Admin — admin.face.js (Phiên bản Thiết kế mới)
   Module Nhận diện Khuôn mặt, Chống Giả mạo MiniFASNet & Quản lý Ảnh Sinh viên
   Giao diện School Management chuyên nghiệp · Slate & Light Theme
   ===================================================================== */

// =====================================================================
// 1. BIẾN TOÀN CỤC & TRẠNG THÁI HỆ THỐNG
// =====================================================================
let adminFaceModelsLoaded = false;
let adminFasnetSession = null;
let adminFasnetLoading = false;
let adminFaceMatcher = null;

// Luồng Camera Quét Điểm danh (Mặc định cố định ESP32-S3)
let adminCameraActive = false;
let adminEspMirrored = false;
let adminInferenceRunning = false;
let adminAntiSpoofEnabled = true; // Luôn bật sẵn khi quét, không cần nút bật tắt thủ công
let adminAnimFrameId = null; // Quản lý requestAnimationFrame để hủy dứt khoát khi tắt cam
let adminGroupOpenState = {}; // Trạng thái mở/đóng các folder accordion ngày
let adminScanManaging = false;
const adminScanSelection = new Set();
let adminScanUndoBatch = null;
let adminScanUndoTimer = null;
// Chế độ hoạt động camera: 'ai' (Điểm danh AI) | 'monitor' (Chỉ xem trực tiếp)
let adminCameraMode = 'ai';
// Cờ ghi nhớ người dùng đã chủ động tắt camera (chống tự bật lại khi chuyển tab)
let adminUserManuallyStopped = false;

// Bộ đệm hiệu năng & Temporal Smoothing chống giả mạo
let adminFpsCounter = 0;
let adminLastFpsTime = performance.now();
let adminConsecutiveSpoofHits = 0;
let adminLastCheckinTime = {}; // Chống spam điểm danh cùng 1 sinh viên trong thời gian ngắn

// Bộ đệm Tensor & Canvas ẩn cho MiniFASNet chuẩn FaceX
const adminCaptureCanvas = document.createElement('canvas');
const adminCaptureCtx = adminCaptureCanvas.getContext('2d', { willReadFrequently: true });
const adminCropCanvas = document.createElement('canvas');
adminCropCanvas.width = 80;
adminCropCanvas.height = 80;
const adminCropCtx = adminCropCanvas.getContext('2d', { willReadFrequently: true });
const adminSpoofTensorBuffer = new Float32Array(3 * 80 * 80);

// Quản lý Modal Chi tiết Khuôn mặt theo từng MSSV
let enrollActiveMssv = '';
let enrollActiveStudent = null;
let enrollPhotos = []; // [{ id, url, descriptor, label, created_at }]
let enrollWebcamStream = null;
let enrollPendingPhoto = null; // { dataUrl, descriptor, detection }
// =====================================================================
// 2. KHỞI TẠO MÔ HÌNH AI (ONNX MiniFASNet-V2 & Face-API)
// =====================================================================
// IP mặc định của ESP32-CAM (đổi ở đây khi router cấp IP khác)
const DEFAULT_ESP_CAM_IP = '192.168.2.168';
const LEGACY_ESP_CAM_IPS = ['10.96.38.99', '192.168.1.1', '192.168.2.169'];
let adminEspDiscoveryTimer = null;
let adminEspDiscoveryPending = null;
let adminEspDiscoveryAbort = null;
let adminEspDiscoveryGeneration = 0;
let adminEspManualIp = false;
let adminEspStreamGeneration = 0;
let adminCameraStartPending = false;

function isPrivateCameraIp(ip) {
  if (typeof ip !== 'string' || !/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
  const parts = ip.split('.').map(Number);
  if (parts.some(n => n > 255)) return false;
  return parts[0] === 10 || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168);
}

function stopAdminEspDiscovery() {
  if (adminEspDiscoveryTimer) clearInterval(adminEspDiscoveryTimer);
  adminEspDiscoveryTimer = null;
  adminEspDiscoveryGeneration++;
  if (adminEspDiscoveryAbort) adminEspDiscoveryAbort.abort();
}

function startAdminEspDiscovery() {
  if (!adminEspManualIp && !adminEspDiscoveryTimer) {
    adminEspDiscoveryTimer = setInterval(() => { void refreshAdminEspAddress(); }, 5000);
  }
}

async function refreshAdminEspAddress() {
  if (adminEspManualIp || !window.supabase?.rpc) return null;
  if (adminEspDiscoveryPending) return adminEspDiscoveryPending;
  const generation = adminEspDiscoveryGeneration;
  const input = document.getElementById('adminEspIpInput');
  const previous = input ? input.value : localStorage.getItem('esp_cam_ip');
  const controller = new AbortController();
  adminEspDiscoveryAbort = controller;
  const timeout = setTimeout(() => controller.abort(), 4000);
  adminEspDiscoveryPending = (async () => {
    try {
      const { data, error } = await window.supabase.rpc('get_camera_endpoint', {
        p_device_id: 'lh-navix-cam'
      }).abortSignal(controller.signal);
      if (error || !data || data.device_id !== 'lh-navix-cam' || !isPrivateCameraIp(data.ip) ||
          generation !== adminEspDiscoveryGeneration || adminEspManualIp ||
          (input && input.value !== previous)) return null;
      const changed = cleanEspCamIp(previous) !== data.ip;
      if (input) input.value = data.ip;
      localStorage.setItem('esp_cam_ip', data.ip);
      if (changed && adminCameraActive) {
        connectAdminEspStream(data.ip);
        sendEspCamPower('active');
      }
      return data.ip;
    } catch (_) {
      return null; // Keep the last address and manual input available during a cloud outage.
    } finally {
      clearTimeout(timeout);
      if (adminEspDiscoveryAbort === controller) adminEspDiscoveryAbort = null;
    }
  })();
  try {
    return await adminEspDiscoveryPending;
  } finally {
    adminEspDiscoveryPending = null;
  }
}

function cleanEspCamIp(raw) {
  let s = (raw || '').trim();
  if (!s) return DEFAULT_ESP_CAM_IP;
  // Hỗ trợ cả trường hợp user nhập hoặc copy dính prefix http://, https:// hoặc ttp://
  s = s.replace(/^h?ttps?:\/\//i, '');
  s = s.replace(/\/.*$/, '');
  return s || DEFAULT_ESP_CAM_IP;
}

// Quản lý âm thanh thông báo và còi ESP32
let adminSoundMuted = localStorage.getItem('admin_sound_muted') === 'true';
let adminLastGlobalBeepTime = 0;

// Quản lý trạng thái luồng stream và fallback thông minh trên Mobile
let adminStreamMode = 'mjpeg'; // 'mjpeg' | 'fast_stream'
let adminFastStreamLoopActive = false;
let adminFastStreamTimer = null;
let adminStreamReconnectTimer = null;
let adminMjpegErrorCount = 0;
let adminLastAiInferenceMs = 0;
const ADMIN_AI_MIN_INTERVAL_MS = 85; // Nhường ~85ms giữa 2 lần suy luận AI để trình duyệt giải mã & vẽ MJPEG 25-30 FPS mượt mà

function formatEspCaptureUrl(raw) {
  const s = cleanEspCamIp(raw);
  let host = s;
  if (s.includes(':')) host = s.split(':')[0];
  return `http://${host}/capture`;
}

// Host ESP32-CAM (không kèm cổng): cùng nguồn IP với luồng stream (ô nhập -> localStorage -> mặc định)
function getEspCamHost() {
  const ipInput = document.getElementById('adminEspIpInput');
  const raw = (ipInput ? ipInput.value.trim() : '') || localStorage.getItem('esp_cam_ip') || DEFAULT_ESP_CAM_IP;
  return cleanEspCamIp(raw).split(':')[0];
}

// Gửi lệnh nguồn tới ESP32-CAM ('active' | 'sleep'); không chặn UI, lỗi mạng bỏ qua.
// Cam vẫn tự ngủ sau 15s không có client nên lệnh này chỉ để phản hồi nhanh hơn.
function sendEspCamPower(mode) {
  try {
    fetch(`http://${getEspCamHost()}/power?mode=${mode}&_=${Date.now()}`, { mode: 'no-cors' }).catch(() => {});
  } catch (_) { }
}
window.sendEspCamPower = sendEspCamPower;

function updateAdminSoundBtn() {
  const btn = document.getElementById('btnAdminSoundToggle');
  if (!btn) return;
  if (adminSoundMuted) {
    btn.innerHTML = '🔇 Đã tắt âm';
    btn.style.color = '#ef4444';
    btn.style.borderColor = 'rgba(239, 68, 68, 0.4)';
  } else {
    btn.innerHTML = '🔊 Âm thanh';
    btn.style.color = 'var(--text)';
    btn.style.borderColor = 'var(--border)';
  }
}

async function silenceEspBuzzerNow() {
  const ipInput = document.getElementById('adminEspIpInput');
  let ip = cleanEspCamIp((ipInput ? ipInput.value.trim() : '') || localStorage.getItem('esp_cam_ip') || DEFAULT_ESP_CAM_IP);
  if (ip.includes(':')) ip = ip.split(':')[0];
  try {
    fetch(`http://${ip}/test_pin?pin=14&val=0&_=${Date.now()}`, { mode: 'no-cors' }).catch(() => { });
  } catch (e) { }
}
window.silenceEspBuzzerNow = silenceEspBuzzerNow;

function toggleAdminSound() {
  adminSoundMuted = !adminSoundMuted;
  localStorage.setItem('admin_sound_muted', adminSoundMuted ? 'true' : 'false');
  updateAdminSoundBtn();
  if (adminSoundMuted) {
    silenceEspBuzzerNow();
    toast('info', 'Đã tắt âm thanh', 'Đã tắt âm thanh loa máy tính và còi ESP32.');
  } else {
    toast('success', 'Đã bật âm thanh', 'Đã bật lại âm thanh thông báo khi điểm danh.');
  }
}
window.toggleAdminSound = toggleAdminSound;

let adminFaceModelsLoading = false;
async function initFaceCamInAdmin(isBackground = false) {
  const ipInput = document.getElementById('adminEspIpInput');
  let savedIp = localStorage.getItem('esp_cam_ip');
  // Chưa lưu, hoặc còn lưu IP cũ / dính prefix -> reset về IP mặc định
  if (!savedIp || LEGACY_ESP_CAM_IPS.includes(savedIp) || savedIp.startsWith('ttp://')) {
    savedIp = DEFAULT_ESP_CAM_IP;
  }
  savedIp = cleanEspCamIp(savedIp);
  if (ipInput) {
    ipInput.value = savedIp;
    ipInput.oninput = () => {
      stopAdminEspDiscovery();
      adminEspManualIp = ipInput.value.trim() !== '';
      const v = cleanEspCamIp(ipInput.value);
      localStorage.setItem('esp_cam_ip', v);
    };
    ipInput.onchange = () => {
      ipInput.value = cleanEspCamIp(ipInput.value);
      localStorage.setItem('esp_cam_ip', ipInput.value);
      if (adminCameraActive) connectAdminEspStream(ipInput.value);
      if (!adminEspManualIp) {
        void refreshAdminEspAddress();
        if (adminCameraActive) startAdminEspDiscovery();
      }
    };
  }
  localStorage.setItem('esp_cam_ip', savedIp);
  void refreshAdminEspAddress();
  updateAdminSoundBtn();

  if (window.location.protocol === 'https:') {
    const alertEl = document.getElementById('adminCamHttpsAlert');
    if (alertEl) alertEl.style.display = 'block';
  }

  // Khởi tạo Lịch sử quét gom nhóm theo ngày từ bộ nhớ
  renderAdminRecentScansGrouped();
  updateAdminCamSessionStatus();

  // Nạp song song MiniFASNet và Face-API
  loadAdminFasnetModel();

  if (adminFaceModelsLoaded) {
    reloadAdminFaceMatcher();
    renderFaceStudentTable();
    const hasActiveSession = Boolean(window.currentSession?.id || (typeof currentSession !== 'undefined' && currentSession?.id));
    if (!adminCameraActive && !adminUserManuallyStopped && (hasActiveSession || !isBackground)) {
      startAdminCamera();
    }
    return;
  }

  if (adminFaceModelsLoading) return;
  adminFaceModelsLoading = true;

  const hudStatus = document.getElementById('adminCamHudStatus');
  if (hudStatus && !isBackground) hudStatus.textContent = '⏳ Đang nạp mô hình Face-API & MiniFASNet...';

  try {
    if (typeof faceapi !== 'undefined' && faceapi.tf && typeof faceapi.tf.setBackend === 'function') {
      let backendOk = false;
      try {
        backendOk = await faceapi.tf.setBackend('webgl');
      } catch (_) {
        backendOk = false;
      }
      if (!backendOk) {
        backendOk = await faceapi.tf.setBackend('cpu');
      }
      if (!backendOk) {
        throw new Error('Không khởi tạo được TensorFlow backend (webgl/cpu).');
      }
      if (typeof faceapi.tf.ready === 'function') {
        await faceapi.tf.ready();
      }
    }
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL).catch(error => {
        console.warn('[FaceCam] Tinh chỉnh mặt chưa sẵn sàng; vẫn giữ kiểm tra danh tính:', error.message);
      })
    ]);
    await Promise.all([syncAdminFacesFromSupabase(false), warmupAdminFaceDetector()]);
    adminFaceModelsLoaded = true;
    renderFaceStudentTable();

    if (hudStatus) {
      hudStatus.textContent = '🟢 AI sẵn sàng — Camera đang hoạt động';
      hudStatus.style.color = 'var(--ok)';
    }

    const hasActiveSession = Boolean(window.currentSession?.id || (typeof currentSession !== 'undefined' && currentSession?.id));
    if (!adminCameraActive && !adminUserManuallyStopped && (hasActiveSession || !isBackground)) {
      startAdminCamera();
    }
  } catch (err) {
    console.error('Lỗi khởi tạo mô hình Face-API:', err);
    if (hudStatus) {
      hudStatus.textContent = '❌ Lỗi tải mô hình AI. Vui lòng kiểm tra kết nối mạng.';
      hudStatus.style.color = 'var(--err)';
    }
  } finally {
    adminFaceModelsLoading = false;
  }
}

// Nạp mô hình MiniFASNet-V2 ONNX chuẩn
async function loadAdminFasnetModel() {
  if (adminFasnetSession || adminFasnetLoading) return;
  adminFasnetLoading = true;
  const pill = document.getElementById('adminFasnetStatusPill');

  try {
    if (typeof ort === 'undefined') {
      console.warn('[MiniFASNet] onnxruntime-web chưa được import.');
      return;
    }
    ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
    ort.env.wasm.numThreads = 1;

    try {
      // Ưu tiên file nội bộ trong thư mục models/
      adminFasnetSession = await ort.InferenceSession.create('models/anti-spoofing/minifasnet_v2.onnx', { executionProviders: ['wasm'] });
      console.log('[MiniFASNet-V2] Nạp thành công từ local models/anti-spoofing/minifasnet_v2.onnx');
    } catch (eLocal) {
      console.warn('[MiniFASNet-V2] File local lỗi, thử HuggingFace CDN...', eLocal.message);
      adminFasnetSession = await ort.InferenceSession.create('https://huggingface.co/garciafido/minifasnet-v2-anti-spoofing-onnx/resolve/main/minifasnet_v2.onnx', { executionProviders: ['wasm'] });
    }

    if (pill) {
      pill.textContent = 'MiniFASNet-V2: Sẵn sàng';
      pill.style.background = 'var(--ok-bg)';
      pill.style.color = 'var(--ok)';
      pill.style.border = '1px solid var(--ok-border)';
    }
  } catch (e) {
    console.error('[MiniFASNet-V2] Lỗi tải model:', e);
    adminFasnetSession = null;
    if (pill) {
      pill.textContent = 'MiniFASNet: Chưa nạp được';
      pill.style.background = 'var(--err-bg)';
      pill.style.color = 'var(--err)';
      pill.style.border = '1px solid var(--err-border)';
    }
  } finally {
    adminFasnetLoading = false;
  }
}

// =====================================================================
// 3. THUẬT TOÁN TIỀN XỬ LÝ & SUY LUẬN CHUẨN FACEX (Scale 2.7x, RAW BGR)
// =====================================================================
function fillSpoofTensorFaceX(srcCanvas, box, scale, dst) {
  const vw = srcCanvas.width;
  const vh = srcCanvas.height;
  const bw = box.width;
  const bh = box.height;
  const bx = box.x;
  const by = box.y;

  // Thuật toán Silent-Face Anti-Spoofing: Crop mở rộng quanh tâm khuôn mặt
  const s = Math.min((vh - 1) / bh, Math.min((vw - 1) / bw, scale));
  const nw = bw * s;
  const nh = bh * s;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;

  let ltx = cx - nw / 2;
  let lty = cy - nh / 2;
  let rbx = cx + nw / 2;
  let rby = cy + nh / 2;

  if (ltx < 0) { rbx -= ltx; ltx = 0; }
  if (lty < 0) { rby -= lty; lty = 0; }
  if (rbx > vw - 1) { ltx -= (rbx - vw + 1); rbx = vw - 1; }
  if (rby > vh - 1) { lty -= (rby - vh + 1); rby = vh - 1; }

  const sw = Math.max(1, Math.floor(rbx - ltx));
  const sh = Math.max(1, Math.floor(rby - lty));

  adminCropCtx.fillStyle = '#000000';
  adminCropCtx.fillRect(0, 0, 80, 80);
  adminCropCtx.drawImage(srcCanvas, Math.floor(ltx), Math.floor(lty), sw, sh, 0, 0, 80, 80);

  const imgData = adminCropCtx.getImageData(0, 0, 80, 80).data;
  const N = 80 * 80;

  // Chuẩn hóa FaceX: RAW pixel trong [0, 255] (không chia 255), thứ tự kênh BGR, layout CHW
  for (let i = 0, p = 0; i < N; i++) {
    const r = imgData[p++];
    const g = imgData[p++];
    const b = imgData[p++];
    p++; // bỏ qua alpha
    dst[i] = b; // Kênh Blue
    dst[N + i] = g; // Kênh Green
    dst[2 * N + i] = r; // Kênh Red
  }
}

// Chạy suy luận MiniFASNet-V2, trả về xác suất 3 lớp: { pPrint, pLive, pReplay, isLive, latency }
async function runMiniFasnetInference(srcCanvas, box) {
  if (!adminFasnetSession) {
    return { ok: false, error: 'Mô hình MiniFASNet chưa nạp xong.' };
  }

  const t0 = performance.now();
  fillSpoofTensorFaceX(srcCanvas, box, 2.7, adminSpoofTensorBuffer);

  const inputTensor = new ort.Tensor('float32', adminSpoofTensorBuffer, [1, 3, 80, 80]);
  const feeds = { [adminFasnetSession.inputNames[0]]: inputTensor };
  const results = await adminFasnetSession.run(feeds);
  const latency = (performance.now() - t0).toFixed(1);

  const raw = results[adminFasnetSession.outputNames[0]].data;
  if (raw.length !== 3 || !Array.from(raw).every(Number.isFinite)) {
    throw new Error('MiniFASNet returned invalid class scores.');
  }

  // Xác minh Output là Logits hay Xác suất
  const sumRaw = raw[0] + raw[1] + raw[2];
  const isAlreadyProb = (Math.abs(sumRaw - 1.0) < 0.05 && raw[0] >= 0 && raw[1] >= 0 && raw[2] >= 0);

  let probs = [0, 0, 0];
  if (isAlreadyProb) {
    probs = [raw[0], raw[1], raw[2]];
  } else {
    // Softmax an toàn số học
    const maxVal = Math.max(raw[0], raw[1], raw[2]);
    const exp = [Math.exp(raw[0] - maxVal), Math.exp(raw[1] - maxVal), Math.exp(raw[2] - maxVal)];
    const sumExp = exp[0] + exp[1] + exp[2];
    probs = exp.map(v => v / sumExp);
  }

  // Thứ tự nhãn chuẩn Silent-Face:
  // Class 0: Print (Ảnh in 2D)
  // Class 1: LIVE (Người thật)
  // Class 2: Replay (Màn hình điện thoại/máy tính)
  const pPrint = probs[0];
  const pLive = probs[1];
  const pReplay = probs[2];

  return {
    ok: true,
    pPrint,
    pLive,
    pReplay,
    latency,
    isLive: (pLive > pPrint && pLive > pReplay && pLive >= 0.50)
  };
}

// =====================================================================
// 4. ĐỒNG BỘ DỮ LIỆU KHUÔN MẶT TỪ SUPABASE & TẠO FACEMATCHER
// =====================================================================
async function syncAdminFacesFromSupabase(showNotification = false) {
  try {
    if (!students || students.length === 0) {
      await loadStudents();
    }

    const { data, error } = await supabase.from('student_face_data')
      .select('mssv, descriptors, thumbnails, updated_at');
    if (error) throw error;

    const rows = data || [];
    let db = {};
    let tdb = {};
    let count = 0;

    rows.forEach(row => {
      let mssv = row.mssv;
      // Tự động chuẩn hóa MSSV cũ 12300555 -> 123000555
      if (mssv === '12300555') {
        mssv = '123000555';
        if (typeof supabase !== 'undefined') {
          supabase.from('student_face_data').upsert({
            mssv: '123000555',
            descriptors: row.descriptors,
            thumbnails: (row.thumbnails || []).map(t => typeof t === 'string' ? t.replace('12300555', '123000555') : { ...t, url: (t.url || '').replace('12300555', '123000555') }),
            updated_at: new Date().toISOString()
          }, { onConflict: 'mssv' }).then(() => {
            supabase.from('student_face_data').delete().eq('mssv', '12300555');
          }).catch(e => console.warn('Lỗi migrate face data:', e));
        }
      }

      const st = (students || []).find(s => s.mssv === mssv);
      const name = st ? st.name : (mssv === '123000555' ? 'Nguyễn Lê Vũ Duy' : mssv);
      const label = `${mssv} - ${name}`;
      const validDescs = (row.descriptors || []).filter(d => Array.isArray(d) && d.length === 128);

      if (validDescs.length > 0) {
        db[label] = validDescs;
        tdb[label] = row.thumbnails || [];
        count++;

        if (typeof studentFaceDataMap !== 'undefined') {
          studentFaceDataMap.set(mssv, {
            count: validDescs.length,
            thumbnails: row.thumbnails || [],
            updated_at: row.updated_at
          });
        }
      }
    });

    // Dọn sạch mọi key cũ liên quan đến 12300555 trong localStorage
    Object.keys(db).forEach(k => { if (k.includes('12300555')) delete db[k]; });
    Object.keys(tdb).forEach(k => { if (k.includes('12300555')) delete tdb[k]; });

    localStorage.setItem('face_descriptors_db', JSON.stringify(db));
    localStorage.setItem('face_thumbnails_db', JSON.stringify(tdb));

    reloadAdminFaceMatcher();
    updateAdminFaceKpi();
    renderFaceStudentTable();

    if (showNotification) {
      toast('ok', 'Đồng bộ thành công', `Đã đồng bộ dữ liệu của ${count} sinh viên vào bộ nhớ AI.`);
    }
  } catch (err) {
    console.error('Lỗi đồng bộ dữ liệu khuôn mặt:', err);
    if (showNotification) {
      toast('err', 'Lỗi đồng bộ Server', err.message);
    }
  }
}

function reloadAdminFaceMatcher() {
  const db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
  const labeled = [];

  for (const [label, vectors] of Object.entries(db)) {
    if (vectors && vectors.length > 0) {
      const descriptors = vectors.map(v => new Float32Array(v));
      labeled.push(new faceapi.LabeledFaceDescriptors(label, descriptors));
    }
  }

  if (labeled.length > 0) {
    // Ngưỡng khoảng cách 0.40; vẫn cần kiểm tra chênh lệch với MSSV đứng thứ hai.
    adminFaceMatcher = new faceapi.FaceMatcher(labeled, 0.40);
  } else {
    adminFaceMatcher = null;
  }
}

function updateAdminFaceKpi() {
  // Đã gỡ bỏ 3 ô thống kê to theo yêu cầu tối giản giao diện
}

// =====================================================================
// 5. ĐIỀU KHIỂN LUỒNG CAMERA ESP32-S3 (CỐ ĐỊNH, KHÔNG DÙNG WEBCAM)
// =====================================================================
async function ensureOpenSession() {
  if (typeof currentSession !== 'undefined' && currentSession && currentSession.id) {
    window.currentSession = currentSession;
    return currentSession;
  }
  if (window.currentSession && window.currentSession.id) {
    return window.currentSession;
  }
  try {
    if (typeof supabase !== 'undefined') {
      const { data } = await supabase.rpc('get_open_session');
      if (data && data.id) {
        if (typeof currentSession !== 'undefined') currentSession = data;
        window.currentSession = data;
        return data;
      }
    }
  } catch (e) {
    console.warn('Lỗi kiểm tra phiên mở:', e);
  }
  return null;
}

async function updateAdminCamSessionStatus() {
  const stStatus = document.getElementById('faceCamSessionStatus');
  if (!stStatus) return;
  const sess = await ensureOpenSession();
  if (sess && sess.id) {
    stStatus.textContent = `🟢 Đang mở: "${sess.session_name || 'Phiên hiện tại'}"`;
    stStatus.style.color = 'var(--ok)';
  } else {
    stStatus.textContent = 'ℹ️ Chưa có phiên mở (Chế độ quét nhận diện)';
    stStatus.style.color = 'var(--muted)';
  }
}

function updateAdminCameraModeUi() {
  const btnAi = document.getElementById('btnCamModeAi');
  const btnMon = document.getElementById('btnCamModeMonitor');
  if (btnAi && btnMon) {
    if (adminCameraMode === 'ai') {
      btnAi.style.background = 'var(--primary)';
      btnAi.style.color = '#fff';
      btnMon.style.background = 'transparent';
      btnMon.style.color = 'var(--muted)';
    } else {
      btnMon.style.background = '#0284c7';
      btnMon.style.color = '#fff';
      btnAi.style.background = 'transparent';
      btnAi.style.color = 'var(--muted)';
    }
  }
  updateAdminCamToggleButton();
}

function updateAdminCamToggleButton() {
  const btn = document.getElementById('btnAdminCamToggle');
  if (!btn) return;
  if (adminCameraActive) {
    btn.innerHTML = '⏹ Dừng camera';
    btn.className = 'btn btn-danger btn-sm btn-cam-toggle';
    btn.style.background = '';
    btn.style.borderColor = '';
  } else {
    if (adminCameraMode === 'monitor') {
      btn.innerHTML = '👁️ Bật Xem Trực Tiếp';
      btn.className = 'btn btn-primary btn-sm btn-cam-toggle';
      btn.style.background = '#0284c7';
      btn.style.borderColor = '#0284c7';
    } else {
      btn.innerHTML = '📡 Bật Điểm Danh AI';
      btn.className = 'btn btn-primary btn-sm btn-cam-toggle';
      btn.style.background = '';
      btn.style.borderColor = '';
    }
  }
}

function switchAdminCameraMode(newMode) {
  if (newMode !== 'ai' && newMode !== 'monitor') return;
  adminCameraMode = newMode;
  updateAdminCameraModeUi();

  const hudStatus = document.getElementById('adminCamHudStatus');
  const canvas = document.getElementById('adminCamOverlayCanvas');

  if (adminCameraActive) {
    if (newMode === 'monitor') {
      adminInferenceRunning = false;
      if (adminAnimFrameId) {
        cancelAnimationFrame(adminAnimFrameId);
        adminAnimFrameId = null;
      }
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      if (hudStatus) {
        hudStatus.innerHTML = `🟢 <b>Chế độ Chỉ xem</b>: Đang phát luồng camera trực tiếp (AI quét mặt đã tắt).`;
        hudStatus.style.color = '#38bdf8';
      }
      updateAttendanceCamStatusPill('monitor');
    } else if (newMode === 'ai') {
      if (!adminFaceModelsLoaded) {
        if (hudStatus) {
          hudStatus.innerHTML = `⏳ Đang nạp mô hình AI nhận diện...`;
          hudStatus.style.color = 'var(--warn)';
        }
        initFaceCamInAdmin(true).then(() => {
          if (adminCameraActive && adminCameraMode === 'ai') {
            startAiInferenceLoop();
          }
        });
      } else {
        startAiInferenceLoop();
      }
      updateAttendanceCamStatusPill('active');
    }
  } else {
    updateAdminCamToggleButton();
  }
}
window.switchAdminCameraMode = switchAdminCameraMode;

function startAiInferenceLoop() {
  if (!adminCameraActive || adminCameraMode !== 'ai') return;
  if (!adminInferenceRunning) {
    adminInferenceRunning = true;
    adminAnimFrameId = requestAnimationFrame(runAdminDetectionLoop);
  }
  const hudStatus = document.getElementById('adminCamHudStatus');
  if (hudStatus) {
    hudStatus.innerHTML = `🟢 <b>Chế độ Điểm danh AI</b>: Đang quét & nhận diện khuôn mặt...`;
    hudStatus.style.color = 'var(--ok)';
  }
}

function toggleAdminCamera() {
  if (adminCameraActive) {
    stopAdminCamera();
  } else {
    startAdminCamera();
  }
}

function startFastFrameStream(captureUrl) {
  const generation = adminEspStreamGeneration;
  if (!adminCameraActive) return;
  adminFastStreamLoopActive = true;
  const img = document.getElementById('adminEspImg');
  const hudStatus = document.getElementById('adminCamHudStatus');

  let isFetching = false;
  const fetchNextFrame = () => {
    if (!adminCameraActive || !adminFastStreamLoopActive || generation !== adminEspStreamGeneration) return;
    if (isFetching) return;
    isFetching = true;

    const frameImg = new Image();
    frameImg.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      isFetching = false;
      frameImg.onload = null;
      frameImg.onerror = null;
      if (generation === adminEspStreamGeneration && adminCameraActive && adminFastStreamLoopActive) {
        adminFastStreamTimer = setTimeout(fetchNextFrame, 800);
      }
    }, 3000);

    frameImg.onload = () => {
      clearTimeout(timer);
      isFetching = false;
      if (generation === adminEspStreamGeneration && adminCameraActive && adminFastStreamLoopActive && img) {
        img.src = frameImg.src;
        if (hudStatus && adminCameraMode === 'monitor') {
          hudStatus.innerHTML = `🟢 <b>Chế độ Chỉ xem</b>: Đang phát luồng Fast Stream (${captureUrl})`;
        }
        updateAttendanceCamStatusPill(adminCameraMode === 'monitor' ? 'monitor' : 'active');
        adminFastStreamTimer = setTimeout(fetchNextFrame, 50); // ~20 FPS mượt mà
      }
    };

    frameImg.onerror = () => {
      clearTimeout(timer);
      isFetching = false;
      if (generation === adminEspStreamGeneration && adminCameraActive && adminFastStreamLoopActive) {
        if (hudStatus) {
          hudStatus.innerHTML = `⚠️ Không thể tải luồng từ <b>${captureUrl}</b>. Hãy kiểm tra nguồn ESP32, Wi-Fi hoặc IP camera.`;
        }
        updateAttendanceCamStatusPill('error');
        adminFastStreamTimer = setTimeout(fetchNextFrame, 1500);
      }
    };

    frameImg.src = `${captureUrl}?t=${Date.now()}`;
  };

  fetchNextFrame();
}

function connectAdminEspStream(rawIp) {
  adminEspStreamGeneration++;
  adminFaceDetectorInputSize = 320;
  adminFastStreamLoopActive = false;
  if (adminFastStreamTimer) clearTimeout(adminFastStreamTimer);
  if (adminStreamReconnectTimer) clearTimeout(adminStreamReconnectTimer);
  adminFastStreamTimer = null;
  adminStreamReconnectTimer = null;
  const img = document.getElementById('adminEspImg');
  const hudStatus = document.getElementById('adminCamHudStatus');
  if (img) {
    img.onload = null;
    img.onerror = null;
    img.removeAttribute('src');
  }
  const streamUrl = formatEspStreamUrl(rawIp);
  const captureUrl = formatEspCaptureUrl(rawIp);
  adminStreamMode = 'mjpeg';

  const isHttps = window.location.protocol === 'https:';
  const httpsAlert = document.getElementById('adminCamHttpsAlert');
  if (isHttps && httpsAlert) {
    httpsAlert.style.display = 'block';
  }

  if (img) {
    img.style.display = 'block';
    img.style.transform = adminEspMirrored ? 'scaleX(-1)' : 'none';
    adminMjpegErrorCount = 0;
    img.onload = () => {
      adminMjpegErrorCount = 0;
      if (hudStatus && adminCameraActive && adminStreamMode === 'mjpeg' && adminCameraMode === 'monitor') {
        hudStatus.innerHTML = `🟢 <b>Chế độ Chỉ xem</b>: Đang phát luồng trực tiếp (${streamUrl})`;
        hudStatus.style.color = '#38bdf8';
      }
      updateAttendanceCamStatusPill(adminCameraMode === 'monitor' ? 'monitor' : 'active');
    };
    img.onerror = () => {
      if (!adminCameraActive) return;
      if (isHttps) {
        if (hudStatus) {
          hudStatus.innerHTML = `⚠️ Trình duyệt chặn kết nối HTTP tới <b>${streamUrl}</b> do trang mở bằng HTTPS (Mixed Content). Vui lòng đổi sang HTTP (chạy <code>chay_web_lan.bat</code>) hoặc bật 'Cho phép nội dung không an toàn' ở icon ổ khóa bên trái URL.`;
        }
        updateAttendanceCamStatusPill('error');
        return;
      }

      // Thử kết nối lại luồng MJPEG cổng 81 tối đa 2 lần trước khi fallback sang Fast Stream cổng 80
      if (adminStreamMode === 'mjpeg') {
        adminMjpegErrorCount++;
        if (adminMjpegErrorCount <= 2) {
          if (!adminStreamReconnectTimer) {
            adminStreamReconnectTimer = setTimeout(() => {
              adminStreamReconnectTimer = null;
              if (adminCameraActive && img && adminStreamMode === 'mjpeg') {
                img.src = `${streamUrl}?t=${Date.now()}`;
              }
            }, 400);
          }
          return;
        }
        console.warn(`[FaceCam] Luồng MJPEG (${streamUrl}) không tải được sau 2 lần thử. Tự động chuyển đổi sang Fast Frame Stream trực tiếp qua cổng 80...`);
        adminStreamMode = 'fast_stream';
        if (hudStatus) {
          hudStatus.textContent = `🔄 Đang chuyển sang luồng Fast Stream trực tiếp (${captureUrl})...`;
        }
        startFastFrameStream(captureUrl);
        return;
      }

      if (hudStatus && adminCameraActive) {
        hudStatus.innerHTML = `⚠️ Không tải được luồng từ <b>${streamUrl}</b>. Hãy kiểm tra nguồn ESP32, kết nối Wi-Fi hoặc IP camera.`;
      }
      updateAttendanceCamStatusPill('error');
      if (adminCameraActive && !adminStreamReconnectTimer) {
        adminStreamReconnectTimer = setTimeout(() => {
          adminStreamReconnectTimer = null;
          if (adminCameraActive && img && adminStreamMode === 'mjpeg') {
            img.src = `${streamUrl}?t=${Date.now()}`;
          }
        }, 3000);
      }
    };
    img.src = streamUrl;
  }

}

async function startAdminCamera(targetMode) {
  if (adminCameraActive || adminCameraStartPending) return;
  adminCameraStartPending = true;
  const startGeneration = adminEspDiscoveryGeneration;
  try {
    await refreshAdminEspAddress();
    if (startGeneration !== adminEspDiscoveryGeneration) return;
    if (targetMode && (targetMode === 'ai' || targetMode === 'monitor')) {
      adminCameraMode = targetMode;
    }
    adminUserManuallyStopped = false; // Reset cờ thủ công khi Admin chủ động bấm bật

    // Đánh thức camera sang ACTIVE ngay (nếu đang STANDBY) để frame đầu tới nhanh hơn
    sendEspCamPower('active');

    updateAdminCameraModeUi();

    // Chỉ bắt buộc nạp mô hình AI nếu đang ở chế độ 'ai'
    if (adminCameraMode === 'ai' && !adminFaceModelsLoaded) {
      if (!adminFaceModelsLoading) {
        initFaceCamInAdmin(true);
      }
      updateAttendanceCamStatusPill('loading');
      let waitCount = 0;
      while (!adminFaceModelsLoaded && waitCount < 30) {
        await new Promise(r => setTimeout(r, 200));
        waitCount++;
      }
      if (!adminFaceModelsLoaded) {
        console.warn('[FaceCam] Mô hình AI đang được tải, vui lòng chờ.');
        return;
      }
    }

    if (startGeneration !== adminEspDiscoveryGeneration) return;

    // Cập nhật trạng thái phiên nếu có, KHÔNG chặn camera hoạt động
    ensureOpenSession().then(sess => {
      updateAdminCamSessionStatus();
      if (!sess && adminCameraMode === 'ai') {
        console.log('[FaceCam] Đang quét tự do (Chưa có phiên điểm danh mở).');
      }
    });

    const placeholder = document.getElementById('adminCamPlaceholder');

    adminCameraActive = true;
    adminConsecutiveSpoofHits = 0;
    adminTrackingMssv = null;
    adminTrackingFrames = 0;

    if (placeholder) placeholder.style.display = 'none';

    // Lấy IP ESP32 từ input
    const ipInput = document.getElementById('adminEspIpInput');
    const rawIp = cleanEspCamIp((ipInput ? ipInput.value : '').trim() || localStorage.getItem('esp_cam_ip') || DEFAULT_ESP_CAM_IP);
    if (ipInput && ipInput.value !== rawIp) ipInput.value = rawIp;
    localStorage.setItem('esp_cam_ip', rawIp);

    connectAdminEspStream(rawIp);
    startAdminEspDiscovery();

    updateAdminCamToggleButton();
    updateAttendanceCamStatusPill(adminCameraMode === 'monitor' ? 'monitor' : 'active');

    // Khởi động AI inference loop CHỈ KHI ở chế độ 'ai'
    if (adminCameraMode === 'ai') {
      startAiInferenceLoop();
    } else {
      adminInferenceRunning = false;
      const canvas = document.getElementById('adminCamOverlayCanvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  } finally {
    adminCameraStartPending = false;
  }
}

function stopAdminCamera() {
  stopAdminEspDiscovery();
  adminEspStreamGeneration++;
  adminFaceDetectorInputSize = 320;
  adminUserManuallyStopped = true; // Ghi nhận Admin đã chủ động dừng
  adminCameraActive = false;
  adminInferenceRunning = false;
  adminFastStreamLoopActive = false;
  if (adminFastStreamTimer) {
    clearTimeout(adminFastStreamTimer);
    adminFastStreamTimer = null;
  }
  adminStreamMode = 'mjpeg';
  if (adminStreamReconnectTimer) {
    clearTimeout(adminStreamReconnectTimer);
    adminStreamReconnectTimer = null;
  }

  // Hủy animation frame
  if (adminAnimFrameId) {
    cancelAnimationFrame(adminAnimFrameId);
    adminAnimFrameId = null;
  }

  // Reset các bộ đệm tracking
  renderAdminIdentityDiagnostics({}, 'stopped');
  adminTrackingMssv = null;
  adminTrackingFrames = 0;
  adminConsecutiveSpoofHits = 0;
  adminLastUnknownFaceDataUrl = null;

  const img = document.getElementById('adminEspImg');
  const placeholder = document.getElementById('adminCamPlaceholder');
  const canvas = document.getElementById('adminCamOverlayCanvas');
  const hudStatus = document.getElementById('adminCamHudStatus');
  const btnQuick = document.getElementById('btnAdminQuickEnrollFromFeed');
  const fpsEl = document.getElementById('adminCamFpsText');

  if (btnQuick) btnQuick.style.display = 'none';
  if (fpsEl) fpsEl.textContent = '0 FPS';

  // Dừng luồng stream và ngắt ảnh (xóa thuộc tính src tránh lỗi icon vỡ khung)
  if (img) {
    img.src = '';
    img.removeAttribute('src');
    img.style.display = 'none';
  }

  // XÓA SẠCH VÀ TRIỆT ĐỂ BOUNDING BOX TRÊN CANVAS
  if (canvas) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  if (placeholder) placeholder.style.display = 'flex';
  updateAdminCamToggleButton();

  if (hudStatus) {
    hudStatus.textContent = 'Camera đã dừng. Bấm nút phía trên để kích hoạt lại.';
    hudStatus.style.color = 'var(--muted)';
  }

  updateAttendanceCamStatusPill('off');
}

function updateAttendanceCamStatusPill(state) {
  const pill = document.getElementById('sessionCamPill');
  const dot = document.getElementById('sessionCamDot');
  const text = document.getElementById('sessionCamText');
  const btn = document.getElementById('btnToggleFaceCam');
  if (!pill) return;

  if (state === 'monitor' || (adminCameraActive && adminCameraMode === 'monitor')) {
    pill.style.display = 'inline-flex';
    pill.style.background = 'rgba(2, 132, 199, 0.12)';
    pill.style.borderColor = 'rgba(2, 132, 199, 0.3)';
    pill.style.color = '#0284c7';
    if (dot) {
      dot.style.background = '#0284c7';
      dot.style.boxShadow = '0 0 6px #0284c7';
    }
    if (text) text.textContent = 'Camera: Đang xem trực tiếp';
    if (btn) btn.innerHTML = '<span>👁️</span> Xem Camera (Trực tiếp) →';
  } else if (state === 'active' || (state !== 'off' && state !== 'error' && adminCameraActive)) {
    pill.style.display = 'inline-flex';
    pill.style.background = 'rgba(34, 197, 94, 0.12)';
    pill.style.borderColor = 'rgba(34, 197, 94, 0.3)';
    pill.style.color = '#15803d';
    if (dot) {
      dot.style.background = '#22c55e';
      dot.style.boxShadow = '0 0 6px #22c55e';
    }
    if (text) text.textContent = 'Camera AI: Đang nhận diện';
    if (btn) btn.innerHTML = '<span>📷</span> Camera AI (Đang chạy) →';
  } else if (state === 'loading') {
    pill.style.display = 'inline-flex';
    pill.style.background = 'rgba(245, 158, 11, 0.12)';
    pill.style.borderColor = 'rgba(245, 158, 11, 0.3)';
    pill.style.color = '#b45309';
    if (dot) {
      dot.style.background = '#f59e0b';
      dot.style.boxShadow = 'none';
    }
    if (text) text.textContent = 'Camera AI: Đang nạp...';
    if (btn) btn.innerHTML = '<span>📷</span> Camera AI (Đang nạp) →';
  } else if (state === 'error') {
    pill.style.display = 'inline-flex';
    pill.style.background = 'rgba(239, 68, 68, 0.12)';
    pill.style.borderColor = 'rgba(239, 68, 68, 0.3)';
    pill.style.color = '#b91c1c';
    if (dot) {
      dot.style.background = '#ef4444';
      dot.style.boxShadow = 'none';
    }
    if (text) text.textContent = 'Camera AI: Lỗi kết nối';
    if (btn) btn.innerHTML = '<span>📷</span> Kiểm tra Camera →';
  } else {
    pill.style.display = 'inline-flex';
    pill.style.background = 'var(--surface-2)';
    pill.style.borderColor = 'var(--border)';
    pill.style.color = 'var(--muted)';
    if (dot) {
      dot.style.background = 'var(--muted)';
      dot.style.boxShadow = 'none';
    }
    if (text) text.textContent = 'Camera AI: Sẵn sàng';
    if (btn) btn.innerHTML = '<span>📷</span> Quét mặt ESP32 →';
  }
}
window.updateAttendanceCamStatusPill = updateAttendanceCamStatusPill;

async function autoStartAdminCameraOnSession() {
  if (adminCameraActive && adminCameraMode === 'ai') return;
  console.log('[FaceCam] Tự động kích hoạt Camera AI ESP32 theo phiên điểm danh...');
  adminUserManuallyStopped = false; // Phiên mới mở: reset cờ thủ công
  adminCameraMode = 'ai'; // Phiên điểm danh luôn dùng chế độ AI
  updateAttendanceCamStatusPill('loading');
  try {
    if (adminCameraActive) {
      switchAdminCameraMode('ai');
    } else {
      await startAdminCamera('ai');
    }
  } catch (e) {
    console.warn('[FaceCam] Không thể tự động bật camera:', e);
    updateAttendanceCamStatusPill('off');
  }
}
window.autoStartAdminCameraOnSession = autoStartAdminCameraOnSession;

function toggleAdminCamFlip() {
  adminEspMirrored = !adminEspMirrored;
  const img = document.getElementById('adminEspImg');
  const transform = adminEspMirrored ? 'scaleX(-1)' : 'none';
  if (img) img.style.transform = transform;
}

function formatEspStreamUrl(raw) {
  const s = cleanEspCamIp(raw);
  let host = s;
  let port = '81';
  if (s.includes(':')) {
    const parts = s.split(':');
    host = parts[0];
    port = parts[1] || '81';
  }
  return `http://${host}:${port}/stream`;
}

// =====================================================================
// 6. VÒNG LẶP NHẬN DIỆN & ĐIỂM DANH THỜI GIAN THỰC (PIPELINE CHÍNH)
// =====================================================================
async function runAdminDetectionLoop() {
  if (!adminCameraActive || !adminInferenceRunning || adminCameraMode !== 'ai') return;

  const media = document.getElementById('adminEspImg');
  const isVideo = media instanceof HTMLVideoElement;
  // CHỈ coi là có frame khi hình ảnh thực sự đã tải thành công (naturalWidth > 0)
  const hasFrame = media && (isVideo ? (media.videoWidth > 0 && !media.paused) : (media.naturalWidth > 0));

  const nowBefore = performance.now();
  if (hasFrame && adminFaceModelsLoaded && (nowBefore - adminLastAiInferenceMs >= ADMIN_AI_MIN_INTERVAL_MS)) {
    adminLastAiInferenceMs = nowBefore;
    await processAdminCameraFrame(media);
  }

  // Đo FPS vòng hiển thị mượt mà
  adminFpsCounter++;
  const now = performance.now();
  if (now - adminLastFpsTime >= 1000) {
    const fpsEl = document.getElementById('adminCamFpsText');
    if (fpsEl && adminCameraActive) fpsEl.textContent = `${adminFpsCounter} FPS`;
    adminFpsCounter = 0;
    adminLastFpsTime = now;
  }

  if (adminCameraActive && adminInferenceRunning && adminCameraMode === 'ai') {
    adminAnimFrameId = requestAnimationFrame(runAdminDetectionLoop);
  }
}

// Biến theo dõi xác thực đa khung hình chắc chắn
let adminTrackingMssv = null;
let adminTrackingFrames = 0;
const REQUIRED_CONFIRM_FRAMES = 4; // 4 lượt xử lý liên tiếp đạt điều kiện; không bảo đảm là 4 ảnh mới từ camera.
// Giá trị thử nghiệm, cần hiệu chỉnh bằng ca đúng/sai/người ngoài trên camera thực tế.
const ADMIN_FACE_MIN_MARGIN = 0.05;
let adminFaceDetectorInputSize = 320;
let adminFaceFrameBusy = false;
let adminFailedRefinement = null;

async function warmupAdminFaceDetector() {
  const snapshot = document.createElement('canvas');
  snapshot.width = 480;
  snapshot.height = 320;
  // Compile both input shapes during model loading, rather than on a person's first scan.
  for (const inputSize of [320, 416]) {
    await faceapi.detectSingleFace(snapshot,
      new faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.22 }));
  }
  const face = document.createElement('canvas');
  face.width = face.height = 150;
  if (faceapi.nets?.faceLandmark68Net?.isLoaded) {
    try {
      await faceapi.nets.faceLandmark68Net.detectLandmarks(face);
    } catch (error) {
      console.warn('[FaceCam] Chưa khởi động được bước tinh chỉnh:', error.message);
    }
  }
  if (faceapi.nets?.faceLandmark68TinyNet?.isLoaded) {
    await faceapi.nets.faceLandmark68TinyNet.detectLandmarks(face);
    await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(face);
  }
}

async function detectAdminFaceWithDescriptor(snapshot, onDetection, generation, timings = null) {
  const started = timings ? performance.now() : 0;
  let inputSize = adminFaceDetectorInputSize;
  let detection = await faceapi.detectSingleFace(snapshot,
    new faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.22 }));
  // The wider pass can recover small faces missed by 320; retain it while tracking.
  if (!detection && inputSize === 320) {
    inputSize = 416;
    detection = await faceapi.detectSingleFace(snapshot,
      new faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.22 }));
  }
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) return null;
  if (timings) timings.detectMs = performance.now() - started;
  adminFaceDetectorInputSize = detection ? inputSize : 320;
  if (!detection) return null;
  onDetection(detection.box);
  // Give the browser a chance to paint the detected box before the remaining models.
  await new Promise(resolve => setTimeout(resolve, 0));
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) return null;
  // Reuse this detection with the library's unchanged landmark/alignment/descriptor path.
  const descriptorStarted = timings ? performance.now() : 0;
  const result = await new faceapi.DetectSingleFaceLandmarksTask(Promise.resolve({ detection }), snapshot, true)
    .withFaceDescriptor();
  if (timings) timings.descriptorMs = performance.now() - descriptorStarted;
  return result;
}

async function refineAdminAmbiguousIdentity(det, identity, generation, timings) {
  if (identity.reason !== 'ambiguous' || !identity.best || !faceapi.nets?.faceLandmark68Net?.isLoaded) return null;
  const started = performance.now();
  if (adminFailedRefinement?.generation === generation && adminFailedRefinement.mssv === identity.best.mssv &&
      started - adminFailedRefinement.at < 500) return null;
  let resolved = false;
  try {
    const refined = await new faceapi.DetectSingleFaceLandmarksTask(
      Promise.resolve({ detection: det.detection }), adminCaptureCanvas, false).withFaceDescriptor();
    if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration || !refined) return null;
    const next = evaluateAdminFaceIdentity(adminFaceMatcher, refined.descriptor);
    // A different winner or a still-small margin is uncertainty, never a shortcut to attendance.
    if (next.accepted && next.best.mssv === identity.best.mssv) {
      resolved = true;
      adminFailedRefinement = null;
      return { det: refined, identity: next };
    }
    return null;
  } catch (_) {
    return null;
  } finally {
    timings.refineMs = performance.now() - started;
    // Retry failed refinement at most twice a second; successful evidence is never reused.
    if (!resolved && adminCameraActive && adminInferenceRunning && generation === adminEspStreamGeneration) {
      adminFailedRefinement = { generation, mssv: identity.best.mssv, at: performance.now() };
    }
  }
}

function evaluateAdminFaceIdentity(matcher, descriptor) {
  const result = { accepted: false, reason: 'no_data', best: null, second: null, margin: null };
  if (!matcher) return result;
  const validVector = v => v && v.length === 128 && Array.from(v).every(Number.isFinite);
  if (!validVector(descriptor)) return { ...result, reason: 'invalid_data' };
  try {
    // Gộp theo MSSV để hai nhãn tên khác nhau của cùng người không thành hai ứng viên.
    const identities = new Map();
    for (const entry of matcher.labeledDescriptors) {
      const mssv = entry.label.split(' - ')[0].trim();
      if (!mssv || !entry.descriptors.length || !entry.descriptors.every(validVector)) {
        return { ...result, reason: 'invalid_data' };
      }
      if (!identities.has(mssv)) identities.set(mssv, { label: entry.label, mssv, descriptors: [] });
      identities.get(mssv).descriptors.push(...entry.descriptors);
    }
    const ranked = Array.from(identities.values(), entry => ({
      label: entry.label, mssv: entry.mssv,
      distance: matcher.computeMeanDistance(descriptor, entry.descriptors)
    })).sort((a, b) => a.distance - b.distance || a.mssv.localeCompare(b.mssv));
    if (!ranked.length) return result;
    if (ranked.some(entry => !Number.isFinite(entry.distance))) return { ...result, reason: 'invalid_data' };
    result.best = ranked[0];
    result.second = ranked[1] || null;
    result.margin = result.second ? result.second.distance - result.best.distance : null;
    // FaceMatcher dùng dấu < (đúng bằng ngưỡng vẫn là unknown).
    if (!(result.best.distance < matcher.distanceThreshold)) result.reason = 'too_far';
    else if (!result.second) result.reason = 'insufficient_identities';
    else if (result.margin < ADMIN_FACE_MIN_MARGIN) result.reason = 'ambiguous';
    else { result.accepted = true; result.reason = 'accepted'; }
    return result;
  } catch (error) {
    return { ...result, reason: 'invalid_data' };
  }
}

const ADMIN_IDENTITY_LOG_KEY = 'admin_face_identity_log_v1';
const ADMIN_IDENTITY_LOG_LIMIT = 100;
const ADMIN_IDENTITY_DISPLAY_MS = 1000;
let adminIdentityLog = null;
let adminIdentityLatest = null;
let adminIdentityLastFace = null;
let adminIdentityPaused = false;
let adminIdentityLastPaint = -Infinity;
let adminIdentityLastSample = -Infinity;
let adminIdentityStorageFailed = false;

function adminIdentityReason(reason) {
  const reasons = {
    no_face: 'Chưa thấy mặt', no_data: 'Chưa có hồ sơ để so khớp',
    invalid_data: 'Dữ liệu khuôn mặt không hợp lệ — cần kiểm tra hồ sơ',
    too_far: 'Chưa đủ giống hồ sơ đã đăng ký',
    insufficient_identities: 'Chưa đủ hai MSSV để kiểm tra chênh lệch',
    ambiguous: 'Hai danh tính quá sát nhau — chưa chốt',
    accepted: 'Qua điều kiện danh tính; còn cần đủ 4 lượt và kiểm tra giả mạo',
    spoof: 'Bị chặn bởi kiểm tra giả mạo', liveness_unavailable: 'Chưa xác minh được người thật',
    stopped: 'Camera đã dừng'
  };
  return reasons[reason] || reason;
}

function loadAdminIdentityLog() {
  if (adminIdentityLog !== null) return;
  try {
    const saved = JSON.parse(localStorage.getItem(ADMIN_IDENTITY_LOG_KEY) || '[]');
    adminIdentityLog = Array.isArray(saved) ? saved.filter(row => row &&
      typeof row.time === 'string' && Number.isFinite(Date.parse(row.time)) &&
      typeof row.reason === 'string').slice(-ADMIN_IDENTITY_LOG_LIMIT) : [];
  } catch (error) {
    adminIdentityLog = [];
    adminIdentityStorageFailed = true;
  }
}

function formatAdminIdentitySample(row) {
  const describe = candidate => candidate && Number.isFinite(candidate.distance)
    ? `${candidate.label}: ${candidate.distance.toFixed(4)}` : '—';
  const timing = row.timings;
  const speed = timing ? `\nThời gian xử lý ảnh (ms): lấy ${timing.captureMs} · dò ${timing.detectMs} · đặc trưng ${timing.descriptorMs} · so khớp ${timing.matchMs} · tinh chỉnh ${timing.refineMs || 0} · người thật ${timing.spoofMs} · tổng ${timing.totalMs}` : '';
  const live = row.liveness ? `\nKiểm tra người thật: ${row.liveness.state}` +
    (Number.isFinite(row.liveness.pLive) ? ` · LIVE ${(row.liveness.pLive * 100).toFixed(1)}%` : '') : '';
  return `Gần nhất: ${describe(row.best)}\nThứ hai: ${describe(row.second)}\n` +
    `Chênh lệch: ${Number.isFinite(row.margin) ? row.margin.toFixed(4) : '—'} · Ngưỡng thử nghiệm: ${row.minMargin}\n` +
    `Kết quả: ${adminIdentityReason(row.reason)}` + live + speed;
}

function paintAdminIdentityDiagnostics(force = false) {
  loadAdminIdentityLog();
  const panel = document.getElementById('adminFaceIdentityDebug');
  if (adminIdentityPaused || (!force && !panel?.open)) return;
  const now = performance.now();
  if (!force && now - adminIdentityLastPaint < ADMIN_IDENTITY_DISPLAY_MS) return;
  adminIdentityLastPaint = now;
  const el = document.getElementById('adminFaceIdentityDiagnostics');
  if (el && adminIdentityLatest) {
    const latest = adminIdentityLatest;
    const sample = latest.best ? latest : adminIdentityLastFace;
    const time = sample ? new Date(sample.time).toLocaleTimeString('vi-VN') : '';
    el.textContent = sample
      ? `Mẫu có mặt gần nhất: ${time}\n${formatAdminIdentitySample(sample)}` +
        (sample !== latest ? `\nTrạng thái hiện tại: ${adminIdentityReason(latest.reason)}` : '')
      : `Trạng thái hiện tại: ${adminIdentityReason(latest.reason)}`;
  }
  const list = document.getElementById('adminFaceIdentityLog');
  if (list) {
    list.replaceChildren();
    for (const row of [...adminIdentityLog].reverse()) {
      const item = document.createElement('div');
      item.style.cssText = 'padding:8px 0;border-bottom:1px solid var(--border);white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;';
      item.textContent = `${new Date(row.time).toLocaleString('vi-VN')}\n${formatAdminIdentitySample(row)}`;
      list.appendChild(item);
    }
  }
  const status = document.getElementById('adminFaceIdentityLogStatus');
  if (status) status.textContent = `${adminIdentityLog.length}/${ADMIN_IDENTITY_LOG_LIMIT} mẫu · ` +
    (adminIdentityStorageFailed ? 'Không lưu được trên trình duyệt; hãy tải log trước khi đóng trang.' : 'Đã lưu trên trình duyệt này.');
}

function renderAdminIdentityDiagnostics(result, reason = result.reason, timings = null, liveness = null) {
  loadAdminIdentityLog();
  const candidate = value => value ? { label: value.label, mssv: value.mssv, distance: value.distance } : null;
  const row = {
    time: new Date().toISOString(), reason,
    best: candidate(result.best), second: candidate(result.second), margin: result.margin ?? null,
    minMargin: ADMIN_FACE_MIN_MARGIN, distanceThreshold: adminFaceMatcher?.distanceThreshold ?? 0.40
  };
  if (timings) {
    row.timings = {};
    for (const key of ['captureMs', 'detectMs', 'descriptorMs', 'matchMs', 'refineMs', 'spoofMs', 'totalMs']) {
      row.timings[key] = Math.round(timings[key] || 0);
    }
  }
  if (liveness) row.liveness = {
    state: liveness.skipped ? 'Chưa chạy' : !liveness.ok ? 'Chưa sẵn sàng hoặc bị lỗi' : liveness.isLive ? 'Đạt' : 'Không đạt',
    pLive: Number.isFinite(liveness.pLive) ? liveness.pLive : null
  };
  adminIdentityLatest = row;
  if (row.best) adminIdentityLastFace = row;
  const now = performance.now();
  // Lấy mẫu có giới hạn; không ghi từng frame và không tác động thời gian suy luận.
  const previous = adminIdentityLog[adminIdentityLog.length - 1];
  const repeatedEmpty = !row.best && previous && !previous.best && previous.reason === reason;
  if (!repeatedEmpty && now - adminIdentityLastSample >= ADMIN_IDENTITY_DISPLAY_MS) {
    adminIdentityLastSample = now;
    adminIdentityLog.push(row);
    if (adminIdentityLog.length > ADMIN_IDENTITY_LOG_LIMIT) adminIdentityLog.shift();
    try {
      localStorage.setItem(ADMIN_IDENTITY_LOG_KEY, JSON.stringify(adminIdentityLog));
      adminIdentityStorageFailed = false;
    } catch (error) { adminIdentityStorageFailed = true; }
  }
  paintAdminIdentityDiagnostics();
}

function toggleAdminIdentityPause() {
  adminIdentityPaused = !adminIdentityPaused;
  const button = document.getElementById('adminFaceIdentityPause');
  if (button) {
    button.textContent = adminIdentityPaused ? 'Tiếp tục hiển thị' : 'Tạm dừng hiển thị';
    button.setAttribute('aria-pressed', String(adminIdentityPaused));
  }
  if (!adminIdentityPaused) paintAdminIdentityDiagnostics(true);
}

function exportAdminIdentityLog() {
  loadAdminIdentityLog();
  const blob = new Blob([JSON.stringify({
    exportedAt: new Date().toISOString(),
    note: 'Nhật ký lấy mẫu tối đa 1 lần/giây, không chứa mọi frame và không xác nhận lưu điểm danh.',
    samples: adminIdentityLog
  }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `face-identity-${Date.now()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function processAdminCameraFrame(media) {
  if (!adminCameraActive || !adminInferenceRunning || adminFaceFrameBusy) return;
  adminFaceFrameBusy = true;
  try {
    await processAdminCameraFrameInternal(media, adminEspStreamGeneration, {
      started: performance.now(), captureMs: 0, detectMs: 0, descriptorMs: 0, matchMs: 0, refineMs: 0, spoofMs: 0
    });
  } finally {
    adminFaceFrameBusy = false;
  }
}

async function processAdminCameraFrameInternal(media, generation, timings) {

  const canvas = document.getElementById('adminCamOverlayCanvas');
  if (!canvas) return;

  const hudStatus = document.getElementById('adminCamHudStatus');

  const w = media.clientWidth || 640;
  const h = media.clientHeight || 480;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Snapshot hình ảnh sang canvas ẩn
  const natW = media.videoWidth || media.naturalWidth || w;
  const natH = media.videoHeight || media.naturalHeight || h;
  if (adminCaptureCanvas.width !== natW || adminCaptureCanvas.height !== natH) {
    adminCaptureCanvas.width = natW;
    adminCaptureCanvas.height = natH;
  }
  const captureStarted = performance.now();
  adminCaptureCtx.drawImage(media, 0, 0, natW, natH);
  timings.captureMs = performance.now() - captureStarted;

  // 1. Show detection immediately; identity and liveness still gate attendance below.
  let det = null;
  try {
    det = await detectAdminFaceWithDescriptor(adminCaptureCanvas, box => {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(box.x * w / natW, box.y * h / natH, box.width * w / natW, box.height * h / natH);
    }, generation, timings);
  } catch (e) { }

  // Guard check 2: Nếu camera đã tắt trong lúc chờ detectSingleFace -> xóa canvas và thoát ngay
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  // NẾU MẤT KHUÔN MẶT: RESET NGAY LẬP TỨC TIẾN TRÌNH XÁC THỰC
  if (!det) {
    timings.totalMs = performance.now() - timings.started;
    renderAdminIdentityDiagnostics({}, 'no_face', timings);
    adminTrackingMssv = null;
    adminTrackingFrames = 0;
    adminLastUnknownFaceDataUrl = null;
    const btnQuick = document.getElementById('btnAdminQuickEnrollFromFeed');
    if (btnQuick) btnQuick.style.display = 'none';
    if (hudStatus) {
      hudStatus.textContent = '🔍 Đang quan sát... Hãy đứng trước camera';
      hudStatus.style.color = 'var(--primary)';
    }
    return;
  }

  const box = det.detection.box;
  const scaleX = w / natW;
  const scaleY = h / natH;
  const drawX = box.x * scaleX;
  const drawY = box.y * scaleY;
  const drawW = box.width * scaleX;
  const drawH = box.height * scaleY;

  // Reject unresolved identities before spending time on liveness. Unknown faces still
  // need liveness for the existing quick-enrollment action.
  const matchStarted = performance.now();
  let identity = evaluateAdminFaceIdentity(adminFaceMatcher, det.descriptor);
  timings.matchMs = performance.now() - matchStarted;
  const refined = await refineAdminAmbiguousIdentity(det, identity, generation, timings);
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) return;
  if (refined) {
    det = refined.det;
    identity = refined.identity;
  }
  const bestMatch = identity.best;
  const needsLiveness = identity.accepted || identity.reason === 'too_far' || identity.reason === 'no_data';
  let antiSpoofResult = { ok: false, isLive: false, skipped: true };
  if (adminAntiSpoofEnabled && needsLiveness) {
    await new Promise(r => setTimeout(r, 0));
    if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const spoofStarted = performance.now();
    if (!adminFasnetSession) {
      antiSpoofResult = { ok: false, isLive: false, error: 'Mô hình người thật chưa sẵn sàng.' };
    } else {
      try {
        antiSpoofResult = await runMiniFasnetInference(adminCaptureCanvas, box);
      } catch (eFas) {
        antiSpoofResult = { ok: false, isLive: false, error: 'Kiểm tra người thật bị lỗi.' };
      }
    }
    timings.spoofMs = performance.now() - spoofStarted;
  }

  // Guard check 3: Nếu camera đã tắt trong lúc chờ suy luận MiniFASNet -> xóa canvas và thoát ngay
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const livenessUnavailable = adminAntiSpoofEnabled && needsLiveness && !antiSpoofResult.ok;
  timings.totalMs = performance.now() - timings.started;
  renderAdminIdentityDiagnostics(identity, livenessUnavailable ? 'liveness_unavailable' :
    antiSpoofResult.ok && !antiSpoofResult.isLive ? 'spoof' : identity.reason, timings, antiSpoofResult);

  // 4. Đánh giá kết hợp & Xác thực Đa Khung Hình Chắc Chắn
  let boxColor = '#3b82f6';
  let statusText = '';
  let progressRatio = 0;

  if (livenessUnavailable || (antiSpoofResult.ok && !antiSpoofResult.isLive)) {
    // Chưa xác minh được người thật hoặc phát hiện giả mạo: hủy chuỗi xác nhận.
    adminTrackingMssv = null;
    adminTrackingFrames = 0;
    adminLastUnknownFaceDataUrl = null;
    const btnQuick = document.getElementById('btnAdminQuickEnrollFromFeed');
    if (btnQuick) btnQuick.style.display = 'none';

    if (livenessUnavailable) {
      adminConsecutiveSpoofHits = 0;
      boxColor = '#d97706';
      statusText = '⚠️ Chưa xác minh được người thật — kiểm tra trạng thái MiniFASNet';
    } else {
      adminConsecutiveSpoofHits++;
      boxColor = '#dc2626';
      const reason = antiSpoofResult.pReplay >= antiSpoofResult.pPrint
        ? `Màn hình điện thoại (${(antiSpoofResult.pReplay * 100).toFixed(1)}%)`
        : `Ảnh in 2D (${(antiSpoofResult.pPrint * 100).toFixed(1)}%)`;
      statusText = `🚫 TỪ CHỐI: Phát hiện ảnh giả [${reason}]`;
    }
    if (hudStatus) {
      hudStatus.textContent = statusText;
      hudStatus.style.color = livenessUnavailable ? 'var(--warn)' : 'var(--err)';
    }
  } else {
    // Chỉ danh tính hợp lệ đã vượt kiểm tra người thật mới được chốt bên dưới.
    adminConsecutiveSpoofHits = 0;

    if (identity.accepted && bestMatch && bestMatch.label !== 'unknown' && bestMatch.distance <= 0.40) {
      const btnQuick = document.getElementById('btnAdminQuickEnrollFromFeed');
      if (btnQuick) btnQuick.style.display = 'none';
      adminLastUnknownFaceDataUrl = null;

      const parts = bestMatch.label.split(' - ');
      const mssv = bestMatch.mssv;
      const name = parts[1] || mssv;
      const distance = bestMatch.distance;

      const recentlyConfirmed = adminLastCheckinTime[mssv] && Date.now() - adminLastCheckinTime[mssv] < 8000;
      if (recentlyConfirmed) {
        adminTrackingMssv = mssv;
        adminTrackingFrames = 0;
      } else if (adminTrackingMssv === mssv) {
        adminTrackingFrames++;
      } else {
        adminTrackingMssv = mssv;
        adminTrackingFrames = 1;
      }

      progressRatio = Math.min(1.0, adminTrackingFrames / REQUIRED_CONFIRM_FRAMES);

      if (recentlyConfirmed || adminTrackingFrames >= REQUIRED_CONFIRM_FRAMES) {
        // ĐÃ GIỮ ĐỦ SỐ FRAMES LIÊN TỤC (REQUIRED_CONFIRM_FRAMES) -> CHỐT ĐIỂM DANH THÀNH CÔNG!
        boxColor = '#16a34a';
        const liveInfo = antiSpoofResult.ok ? ` · LIVE: ${(antiSpoofResult.pLive * 100).toFixed(0)}%` : '';
        statusText = `✅ ĐÃ XÁC THỰC: ${name} (${mssv})${liveInfo}`;

        if (hudStatus) {
          hudStatus.textContent = statusText;
          hudStatus.style.color = 'var(--ok)';
        }

        // Cắt ảnh khuôn mặt hiện tại từ camera để lưu vào lịch sử quét cụ thể
        let capturedFaceDataUrl = '';
        if (!recentlyConfirmed) try {
          const cropCanvas = document.createElement('canvas');
          const pad = Math.round(box.width * 0.25);
          const cropX = Math.max(0, box.x - pad);
          const cropY = Math.max(0, box.y - pad);
          const cropW = Math.min(adminCaptureCanvas.width - cropX, box.width + pad * 2);
          const cropH = Math.min(adminCaptureCanvas.height - cropY, box.height + pad * 2);
          cropCanvas.width = cropW;
          cropCanvas.height = cropH;
          const cropCtx = cropCanvas.getContext('2d');
          cropCtx.drawImage(adminCaptureCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
          capturedFaceDataUrl = cropCanvas.toDataURL('image/jpeg', 0.85);
        } catch (e) { }

        // Kích hoạt điểm danh hợp lệ
        if (!recentlyConfirmed) executeFaceCheckin(mssv, name, distance, antiSpoofResult, capturedFaceDataUrl);
        // Reset tracking frames sau khi chốt điểm danh để không kích hoạt lặp lại ở frame kế tiếp
        adminTrackingFrames = 0;
      } else {
        boxColor = '#2563eb';
        const pct = Math.round(progressRatio * 100);
        statusText = `⏳ Giữ yên khuôn mặt: ${name} [${adminTrackingFrames}/${REQUIRED_CONFIRM_FRAMES}] (${pct}%)`;

        if (hudStatus) {
          hudStatus.textContent = statusText;
          hudStatus.style.color = 'var(--primary)';
        }
      }
    } else {
      adminTrackingMssv = null;
      adminTrackingFrames = 0;
      boxColor = '#d97706';
      const rejectionMessages = {
        ambiguous: '⚠️ Chưa phân biệt rõ hai hồ sơ — xem bảng kiểm tra danh tính',
        insufficient_identities: '⚠️ Cần ít nhất hai hồ sơ sinh viên để kiểm tra danh tính',
        invalid_data: '⚠️ Dữ liệu khuôn mặt không hợp lệ — cần kiểm tra hồ sơ',
        no_data: '⚠️ Chưa có dữ liệu khuôn mặt sinh viên',
        too_far: '⚠️ Chưa nhận diện chắc chắn — hãy nhìn thẳng và quét lại'
      };
      statusText = rejectionMessages[identity.reason] || '⚠️ Chưa xác định được danh tính';
      if (hudStatus) {
        hudStatus.textContent = statusText;
        hudStatus.style.color = 'var(--warn)';
      }

      adminLastUnknownFaceDataUrl = null;
      const quickEnrollButton = document.getElementById('btnAdminQuickEnrollFromFeed');
      if (quickEnrollButton) quickEnrollButton.style.display = 'none';
      // Chỉ hỗ trợ đăng ký nhanh khi chưa có kết quả phù hợp, không gán lại ca nhập nhằng.
      if (identity.reason === 'too_far' || identity.reason === 'no_data') try {
        const cropCanvas = document.createElement('canvas');
        const pad = Math.round(box.width * 0.25);
        const cropX = Math.max(0, box.x - pad);
        const cropY = Math.max(0, box.y - pad);
        const cropW = Math.min(adminCaptureCanvas.width - cropX, box.width + pad * 2);
        const cropH = Math.min(adminCaptureCanvas.height - cropY, box.height + pad * 2);
        cropCanvas.width = cropW;
        cropCanvas.height = cropH;
        const cropCtx = cropCanvas.getContext('2d');
        cropCtx.drawImage(adminCaptureCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        adminLastUnknownFaceDataUrl = cropCanvas.toDataURL('image/jpeg', 0.9);

        const btnQuick = document.getElementById('btnAdminQuickEnrollFromFeed');
        if (btnQuick) btnQuick.style.display = 'inline-flex';
      } catch (e) { }
    }
  }

  // Guard check 4: Tuyệt đối không vẽ nếu camera đã bị tắt
  if (!adminCameraActive || !adminInferenceRunning || generation !== adminEspStreamGeneration) {
    ctx.clearRect(0, 0, w, h);
    return;
  }

  // Vẽ bounding box trang nhã trên canvas
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.strokeStyle = boxColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(drawX, drawY, drawW, drawH);

  // Thanh tiến trình xác thực (Progress Bar)
  if (progressRatio > 0 && progressRatio < 1.0) {
    const barH = 5;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(drawX, drawY + drawH + 4, drawW, barH);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(drawX, drawY + drawH + 4, drawW * progressRatio, barH);
  }

  // Nhãn trên khung khuôn mặt
  ctx.fillStyle = boxColor;
  const tagH = 22;
  const tagW = Math.max(140, ctx.measureText(statusText).width + 16);
  ctx.fillRect(drawX, Math.max(0, drawY - tagH), tagW, tagH);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11.5px Plus Jakarta Sans, sans-serif';
  ctx.fillText(statusText, drawX + 8, Math.max(14, drawY - 6));
  ctx.restore();
}

// =====================================================================
// 7. GHI NHẬN ĐIỂM DANH & HIỂN THỊ HỒ SƠ SINH VIÊN
// =====================================================================
async function executeFaceCheckin(mssv, name, distance, antiSpoofResult, capturedFacePhotoUrl = '') {
  const now = Date.now();
  // Chống điểm danh lặp lại cùng một sinh viên trong vòng 8 giây
  if (adminLastCheckinTime[mssv] && (now - adminLastCheckinTime[mssv] < 8000)) {
    return;
  }
  adminLastCheckinTime[mssv] = now;

  const st = (students || []).find(s => s.mssv === mssv);
  const avatar = st?.avatar || `images/faces/${mssv}.png`;
  const timeFormatted = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const confidencePct = Math.max(0, Math.min(100, Math.round((1 - distance / 0.6) * 100)));
  const livePct = antiSpoofResult?.ok ? (antiSpoofResult.pLive * 100).toFixed(1) : '98.5';

  // 1. KÍCH HOẠT CÒI ESP32 (1 tiếng bíp) & LOA WEB (Có khóa cooldown 4 giây chống kêu liên hồi)
  const canPlayBeep = !adminSoundMuted && (now - adminLastGlobalBeepTime >= 4000);
  if (canPlayBeep) {
    adminLastGlobalBeepTime = now;
    triggerEspBuzzer('success');
    playAdminSuccessBeep();
  }
  renderRecognizedStudentCard(st, mssv, name, avatar, timeFormatted, distance, antiSpoofResult);

  // 2. KIỂM TRA PHIÊN MỞ: Tự động lấy session từ bộ nhớ hoặc Supabase
  const activeSession = await ensureOpenSession();
  const sessionId = activeSession?.id || (typeof currentSession !== 'undefined' && currentSession?.id ? currentSession.id : (window.currentSession?.id || null));

  if (!sessionId) {
    // Chưa mở phiên điểm danh: Vẫn lưu vào lịch sử quét kiểm tra và còi vẫn kêu thành công!
    addRecentScanRecord(st, mssv, name, avatar, timeFormatted, 'Đã nhận diện (Chưa mở phiên)', confidencePct, livePct, capturedFacePhotoUrl);
    toast('info', 'Đã nhận diện', `${name} (${mssv}) · Nhận diện thành công (Hiện chưa có phiên điểm danh mở).`);
    return;
  }

  // 2. Ghi nhận vào Supabase qua RPC kiosk_record_face_checkin
  let checkinStatus = 'có mặt';
  let isLate = false;
  const note = `Camera AI (Khớp: ${confidencePct}%, LIVE: ${livePct}%)`;

  try {
    const { data, error } = await supabase.rpc('kiosk_record_face_checkin', {
      p_session_id: sessionId,
      p_mssv: mssv,
      p_note: note
    });

    if (error) {
      console.warn('Lỗi RPC kiosk_record_face_checkin:', error);
      toast('err', 'Điểm danh thất bại', error.message || 'Máy chủ không ghi nhận được.');
      return;
    } else if (data) {
      if (data.ok === false) {
        toast('warn', 'Không thể điểm danh', data.message || 'Phiên không hợp lệ hoặc đã kết thúc');
        return;
      }
      if (data.code === 'ALREADY') {
        toast('info', 'Đã điểm danh', `${name} (${mssv}) đã được điểm danh trước đó.`);
        addRecentScanRecord(st, mssv, name, avatar, timeFormatted, data.status || 'có mặt', confidencePct, livePct, capturedFacePhotoUrl);
        return;
      }
      if (data.status === 'đi muộn') {
        isLate = true;
        checkinStatus = 'đi muộn';
      }
    }
  } catch (e) {
    console.error('Lỗi khi gọi điểm danh:', e);
    toast('err', 'Lỗi kết nối', 'Không thể gửi dữ liệu điểm danh lên máy chủ.');
    return;
  }

  // 3. Cập nhật state điểm danh giao diện Admin
  if (typeof attendanceMap !== 'undefined') {
    const prev = attendanceMap[mssv] || {};
    attendanceMap[mssv] = {
      ...prev,
      status: checkinStatus,
      time: timeFormatted,
      editedAt: new Date().toISOString(),
      category: 'Khuôn mặt',
      note: note
    };
    if (typeof renderAll === 'function') renderAll();
  }

  // 4. Lưu vào lịch sử quét theo ngày (Accordion)
  addRecentScanRecord(st, mssv, name, avatar, timeFormatted, checkinStatus, confidencePct, livePct, capturedFacePhotoUrl);
  toast(isLate ? 'warn' : 'ok', isLate ? 'Điểm danh trễ' : 'Điểm danh thành công', `${name} (${mssv}) → ${isLate ? 'Đi muộn' : 'Có mặt'}`);
}

function renderRecognizedStudentCard(student, mssv, name, avatar, timeStr, distance, antiSpoof) {
  const container = document.getElementById('adminRecognizedCard');
  if (!container) return;

  const className = student?.class || '—';
  const confidencePct = Math.max(0, Math.min(100, Math.round((1 - distance / 0.6) * 100)));
  const livePct = antiSpoof?.ok ? (antiSpoof.pLive * 100).toFixed(1) : '98.5';

  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;padding:14px 16px;background:var(--ok-bg);border:1.5px solid var(--ok-border);border-radius:12px;animation:fadeSlideInAdmin 0.25s ease-out;">
      <img src="${escapeHtml(avatar)}" onerror="this.src='images/logo.png'" style="width:58px;height:58px;border-radius:10px;object-fit:cover;border:2px solid var(--ok);background:#fff;flex-shrink:0;">
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <h4 style="margin:0;font-size:15px;font-weight:800;color:var(--text);">${escapeHtml(name)}</h4>
          <span style="font-size:11px;font-weight:800;background:var(--ok);color:#fff;padding:2px 8px;border-radius:4px;">✓ ĐÃ NHẬN DIỆN</span>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;font-family:'JetBrains Mono',monospace;">
          MSSV: <b>${escapeHtml(mssv)}</b> · Lớp: <b>${escapeHtml(className)}</b>
        </div>
        <div style="font-size:11.5px;color:var(--ok);font-weight:700;margin-top:4px;display:flex;gap:12px;flex-wrap:wrap;">
          <span>🎯 Khớp khuôn mặt: ${confidencePct}%</span>
          <span>🛡️ LIVE: ${livePct}%</span>
          <span style="color:var(--muted);">⏱️ ${timeStr}</span>
        </div>
      </div>
    </div>
  `;
}

// =====================================================================
// MODULE LỊCH SỬ QUÉT PHIÊN THEO THƯ MỤC NGÀY (ACCORDION)
// =====================================================================
function getVietnameseDayOfWeek(date) {
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return days[date.getDay()];
}

function loadAdminRecentScans() {
  try {
    const raw = localStorage.getItem('admin_camera_scan_history_v2');
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveAdminRecentScans(records) {
  try {
    // Giữ tối đa 50 lượt quét mới nhất để tiết kiệm bộ nhớ
    const trimmed = (records || []).slice(0, 50);
    localStorage.setItem('admin_camera_scan_history_v2', JSON.stringify(trimmed));
  } catch (e) {
    console.warn('Lỗi lưu lịch sử quét vào localStorage:', e);
  }
}

function addRecentScanRecord(student, mssv, name, avatar, timeFormatted, status, confidencePct, livePct, facePhotoUrl) {
  const now = new Date();
  const dateKey = now.toLocaleDateString('sv-SE'); // YYYY-MM-DD
  const dayOfWeekStr = getVietnameseDayOfWeek(now);
  const dateFormatted = now.toLocaleDateString('vi-VN');

  const newRecord = {
    id: 'scan_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    timestamp: Date.now(),
    dateKey: dateKey,
    dayOfWeekStr: dayOfWeekStr,
    dateFormatted: dateFormatted,
    timeFormatted: timeFormatted,
    sessionName: (typeof currentSession !== 'undefined' && currentSession?.session_name) ? currentSession.session_name : 'Phiên hiện tại',
    sessionId: (typeof currentSession !== 'undefined' && currentSession?.id) ? currentSession.id : '',
    mssv: mssv,
    name: name,
    avatar: avatar || `images/faces/${mssv}.png`,
    className: student?.class || '—',
    status: status || 'có mặt',
    confidencePct: confidencePct || 95,
    livePct: livePct || '98.5',
    facePhotoUrl: facePhotoUrl || ''
  };

  const currentScans = loadAdminRecentScans();
  currentScans.unshift(newRecord);
  saveAdminRecentScans(currentScans);

  // Mặc định mở thư mục ngày hôm nay
  adminGroupOpenState[dateKey] = true;

  renderAdminRecentScansGrouped();
}

function renderAdminRecentScansGrouped() {
  const list = document.getElementById('adminRecentScansList');
  const countEl = document.getElementById('adminScanCount');
  if (!list) return;

  const scans = loadAdminRecentScans();
  if (countEl) countEl.textContent = scans.length;
  const presentIds = new Set(scans.map(item => item.id));
  for (const id of adminScanSelection) {
    if (!presentIds.has(id)) adminScanSelection.delete(id);
  }
  updateAdminScanManagement(scans);

  if (scans.length === 0) {
    list.innerHTML = `
      <div id="adminRecentEmpty" style="text-align:center;padding:36px 12px;color:var(--muted);font-size:12px;font-style:italic;">
        Chưa có lượt quét nào trong các phiên.
      </div>
    `;
    return;
  }

  // Gom nhóm theo dateKey (YYYY-MM-DD)
  const groups = {};
  scans.forEach(item => {
    const dKey = item.dateKey || 'Khác';
    if (!groups[dKey]) {
      groups[dKey] = {
        dateKey: dKey,
        dayOfWeekStr: item.dayOfWeekStr || 'Ngày',
        dateFormatted: item.dateFormatted || dKey,
        items: []
      };
    }
    groups[dKey].items.push(item);
  });

  const todayKey = new Date().toLocaleDateString('sv-SE');
  const sortedDateKeys = Object.keys(groups).sort().reverse();
  let html = '';

  sortedDateKeys.forEach(dKey => {
    const grp = groups[dKey];
    const isToday = (dKey === todayKey);
    const isOpen = (adminGroupOpenState[dKey] !== undefined) ? adminGroupOpenState[dKey] : isToday;

    const studentItemsHtml = grp.items.map(item => {
      const isLate = (item.status === 'đi muộn');
      const badgeHtml = (item.status === 'Đã nhận diện')
        ? `<span style="font-size:10.5px;font-weight:700;color:var(--muted);background:var(--surface-2);border:1px solid var(--border);padding:2px 6px;border-radius:4px;">Nhận diện</span>`
        : (isLate
          ? `<span style="font-size:10.5px;font-weight:700;color:var(--warn);background:var(--warn-bg);border:1px solid var(--warn-border);padding:2px 6px;border-radius:4px;">Đi muộn</span>`
          : `<span style="font-size:10.5px;font-weight:700;color:var(--ok);background:var(--ok-bg);border:1px solid var(--ok-border);padding:2px 6px;border-radius:4px;">Có mặt</span>`);

      const photoSrc = item.facePhotoUrl || item.avatar || 'images/logo.png';

      return `
        <div data-scan-id="${escapeHtml(item.id)}" onclick="openFaceScanDetail(this.dataset.scanId)" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;border:1px solid var(--border);background:var(--surface);cursor:pointer;transition:all 0.15s ease;" onmouseover="this.style.background='var(--surface-2)'" onmouseout="this.style.background='var(--surface)'" title="Bấm để xem lịch sử quét chi tiết của sinh viên này">
          ${adminScanManaging ? `<label class="scan-select" onclick="event.stopPropagation()"><input type="checkbox" data-scan-select="${escapeHtml(item.id)}" aria-label="${escapeHtml('Chọn lượt quét ' + item.name + ' lúc ' + item.timeFormatted)}" onchange="selectAdminScan(this.dataset.scanSelect, this.checked)" ${adminScanSelection.has(item.id) ? 'checked' : ''}></label>` : ''}
          <img src="${escapeHtml(photoSrc)}" onerror="this.src='images/logo.png'" style="width:34px;height:34px;border-radius:6px;object-fit:cover;border:1px solid var(--border);background:#fff;flex-shrink:0;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.name)}</div>
            <div style="font-size:11px;color:var(--muted);font-family:'JetBrains Mono',monospace;">${escapeHtml(item.mssv)} · ⏱️ ${escapeHtml(item.timeFormatted)}</div>
          </div>
          <div>${badgeHtml}</div>
          <span style="font-size:12px;color:var(--muted);font-weight:700;">›</span>
        </div>
      `;
    }).join('');

    html += `
      <div class="scan-date-group-card" style="border:1px solid var(--border);border-radius:10px;background:var(--surface);margin-bottom:8px;flex-shrink:0;">
        <div id="scanGroupHeader_${dKey}" onclick="toggleScanDateGroup('${dKey}')" style="position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:var(--surface-2);cursor:pointer;user-select:none;border-bottom:${isOpen ? '1px solid var(--border)' : 'none'};border-top-left-radius:9px;border-top-right-radius:9px;border-bottom-left-radius:${isOpen ? '0px' : '9px'};border-bottom-right-radius:${isOpen ? '0px' : '9px'};" title="Bấm để mở/đóng danh sách">
          <div style="display:flex;align-items:center;gap:7px;font-weight:700;font-size:12px;color:var(--text);">
            ${adminScanManaging ? `<label class="scan-select" onclick="event.stopPropagation()"><input type="checkbox" data-scan-date="${escapeHtml(dKey)}" aria-label="${escapeHtml('Chọn ngày ' + grp.dateFormatted)}" onchange="selectAdminScanDate(this.dataset.scanDate, this.checked)"></label>` : ''}
            <span>📁</span>
            <span>${escapeHtml(grp.dayOfWeekStr)}, ${escapeHtml(grp.dateFormatted)}</span>
            <span style="font-size:11px;color:var(--muted);font-weight:600;">(${grp.items.length} lượt)</span>
          </div>
          <span id="scanGroupIcon_${dKey}" style="font-size:11px;color:var(--muted);font-weight:800;">${isOpen ? '▲' : '▼'}</span>
        </div>
        <div id="scanGroupContent_${dKey}" style="display:${isOpen ? 'flex' : 'none'};flex-direction:column;gap:5px;padding:8px;background:var(--bg);border-bottom-left-radius:9px;border-bottom-right-radius:9px;">
          ${studentItemsHtml}
        </div>
      </div>
    `;
  });

  list.innerHTML = html;
  updateAdminScanManagement(scans);
}

function toggleAdminScanManagement() {
  adminScanManaging = !adminScanManaging;
  adminScanSelection.clear();
  const more = document.getElementById('adminScanMore');
  if (more) more.open = false;
  renderAdminRecentScansGrouped();
}

function selectAdminScan(id, selected) {
  if (selected) adminScanSelection.add(id);
  else adminScanSelection.delete(id);
  updateAdminScanManagement(loadAdminRecentScans());
}

function selectAdminScanDate(dateKey, selected) {
  const scans = loadAdminRecentScans();
  scans.filter(item => (item.dateKey || 'Khác') === dateKey).forEach(item => {
    if (selected) adminScanSelection.add(item.id);
    else adminScanSelection.delete(item.id);
  });
  updateAdminScanManagement(scans);
}

function updateAdminScanManagement(scans) {
  const card = document.querySelector('.admin-face-history-card');
  if (card) card.classList.toggle('is-managing', adminScanManaging || !!adminScanUndoBatch);
  const panel = document.getElementById('adminScanManagement');
  const manage = document.getElementById('adminScanManage');
  const remove = document.getElementById('adminScanDeleteSelected');
  const all = document.getElementById('adminScanDeleteAll');
  if (panel) panel.hidden = !adminScanManaging;
  if (manage) {
    manage.textContent = adminScanManaging ? 'Xong' : 'Quản lý lịch sử';
    manage.setAttribute('aria-pressed', String(adminScanManaging));
  }
  const selectedCount = scans.filter(item => adminScanSelection.has(item.id)).length;
  if (remove) {
    remove.textContent = `Xóa ${selectedCount} lượt đã chọn`;
    remove.disabled = selectedCount === 0 || !!adminScanUndoBatch;
  }
  if (all) all.disabled = scans.length === 0 || !!adminScanUndoBatch;
  document.querySelectorAll('[data-scan-select]').forEach(input => {
    input.checked = adminScanSelection.has(input.dataset.scanSelect);
  });
  document.querySelectorAll('[data-scan-date]').forEach(input => {
    const items = scans.filter(item => (item.dateKey || 'Khác') === input.dataset.scanDate);
    const count = items.filter(item => adminScanSelection.has(item.id)).length;
    input.checked = items.length > 0 && count === items.length;
    input.indeterminate = count > 0 && count < items.length;
  });
}

// Destructive actions must stop on unreadable storage, never treat it as an empty history.
function readAdminScansForDeletion() {
  const records = JSON.parse(localStorage.getItem('admin_camera_scan_history_v2') || '[]');
  if (!Array.isArray(records) || records.some(item => !item || typeof item.id !== 'string')) {
    throw new Error('Lịch sử quét không hợp lệ');
  }
  return records;
}

function deleteSelectedAdminScans() {
  deleteAdminScans(false);
}

function deleteAdminScans(all) {
  if (adminScanUndoBatch) return;
  try {
    const snapshot = readAdminScansForDeletion();
    const chosen = snapshot.filter(item => all || adminScanSelection.has(item.id));
    if (!chosen.length) return;
    const dates = new Map();
    chosen.forEach(item => {
      const date = item.dateFormatted || item.dateKey || 'Không rõ ngày';
      dates.set(date, (dates.get(date) || 0) + 1);
    });
    const summary = [...dates].map(([date, count]) => `${date}: ${count} lượt`).join('\n');
    const message = `${all ? 'Xóa toàn bộ' : 'Xóa'} ${chosen.length} lượt quét?\n${summary}\n\nChỉ xóa lịch sử trên trình duyệt này. Không xóa dữ liệu điểm danh trên hệ thống.\nCó thể hoàn tác trong 10 giây nếu giữ trang này mở.`;
    if (all) {
      if (prompt(message + '\n\nNhập XÓA để xác nhận:') !== 'XÓA') return;
    } else if (!confirm(message)) return;

    // Re-read after confirmation: other tabs or incoming scans may have added records.
    const ids = new Set(chosen.map(item => item.id));
    const latest = readAdminScansForDeletion();
    const removed = latest.filter(item => ids.has(item.id));
    if (!removed.length) return;
    localStorage.setItem('admin_camera_scan_history_v2', JSON.stringify(latest.filter(item => !ids.has(item.id))));
    adminScanUndoBatch = { records: removed, expiresAt: Date.now() + 10000 };
    adminScanSelection.clear();
    const more = document.getElementById('adminScanMore');
    if (more) more.open = false;
    renderAdminRecentScansGrouped();
    updateAdminScanUndo();
    adminScanUndoTimer = setInterval(updateAdminScanUndo, 250);
  } catch (error) {
    console.warn('Không thể xóa lịch sử quét:', error);
    toast('err', 'Chưa xóa lịch sử', 'Không thể đọc hoặc lưu lịch sử. Vui lòng thử lại.');
  }
}

function updateAdminScanUndo() {
  const panel = document.getElementById('adminScanUndo');
  if (!adminScanUndoBatch) {
    if (panel) panel.hidden = true;
    return;
  }
  const seconds = Math.max(0, Math.ceil((adminScanUndoBatch.expiresAt - Date.now()) / 1000));
  if (!seconds) {
    adminScanUndoBatch = null;
    clearInterval(adminScanUndoTimer);
    adminScanUndoTimer = null;
    if (panel) panel.hidden = true;
    updateAdminScanManagement(loadAdminRecentScans());
    return;
  }
  if (panel) panel.hidden = false;
  const text = document.getElementById('adminScanUndoText');
  if (text) text.textContent = `Đã xóa ${adminScanUndoBatch.records.length} lượt. Hoàn tác trong ${seconds} giây; giữ trang này mở.`;
}

function undoAdminScanDeletion() {
  if (!adminScanUndoBatch) return;
  if (Date.now() >= adminScanUndoBatch.expiresAt) {
    updateAdminScanUndo();
    return;
  }
  try {
    const current = readAdminScansForDeletion();
    const ids = new Set(current.map(item => item.id));
    const restored = current.concat(adminScanUndoBatch.records.filter(item => !ids.has(item.id)))
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    // Do not trim here: undo must preserve both removed records and newly arrived scans.
    localStorage.setItem('admin_camera_scan_history_v2', JSON.stringify(restored));
    adminScanUndoBatch = null;
    clearInterval(adminScanUndoTimer);
    adminScanUndoTimer = null;
    updateAdminScanUndo();
    renderAdminRecentScansGrouped();
    toast('ok', 'Đã hoàn tác', 'Đã khôi phục các lượt quét vừa xóa.');
  } catch (error) {
    console.warn('Không thể hoàn tác lịch sử quét:', error);
    toast('err', 'Chưa thể hoàn tác', 'Không thể lưu lịch sử. Hãy thử lại trước khi hết thời gian hoàn tác.');
  }
}

function toggleScanDateGroup(dateKey) {
  const content = document.getElementById(`scanGroupContent_${dateKey}`);
  const icon = document.getElementById(`scanGroupIcon_${dateKey}`);
  const header = document.getElementById(`scanGroupHeader_${dateKey}`);
  if (!content) return;

  const isVisible = (content.style.display === 'flex');
  content.style.display = isVisible ? 'none' : 'flex';
  if (icon) icon.textContent = isVisible ? '▼' : '▲';
  if (header) {
    header.style.borderBottom = isVisible ? 'none' : '1px solid var(--border)';
    header.style.borderBottomLeftRadius = isVisible ? '9px' : '0px';
    header.style.borderBottomRightRadius = isVisible ? '9px' : '0px';
  }
  adminGroupOpenState[dateKey] = !isVisible;
}

function openFaceScanDetail(scanId) {
  const scans = loadAdminRecentScans();
  const item = scans.find(s => s.id === scanId);
  if (!item) return;

  const content = document.getElementById('faceScanDetailContent');
  const modal = document.getElementById('faceScanDetailModal');
  if (!content || !modal) return;

  const faceImg = item.facePhotoUrl || item.avatar || 'images/logo.png';
  const avatarImg = item.avatar || 'images/logo.png';

  const isLate = (item.status === 'đi muộn');
  const statusBadge = isLate
    ? `<span style="font-size:11px;font-weight:700;color:var(--warn);background:var(--warn-bg);border:1px solid var(--warn-border);padding:3px 10px;border-radius:6px;">Đi muộn</span>`
    : `<span style="font-size:11px;font-weight:700;color:var(--ok);background:var(--ok-bg);border:1px solid var(--ok-border);padding:3px 10px;border-radius:6px;">Có mặt</span>`;

  content.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:14px;">
      <!-- So sánh ảnh camera bắt được vs avatar hồ sơ -->
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;padding:12px;background:var(--surface-2);border-radius:10px;border:1px solid var(--border);">
        <div style="text-align:center;">
          <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:5px;">📷 ẢNH QUÉT CAMERA</div>
          <img src="${escapeHtml(faceImg)}" onerror="this.src='images/logo.png'" style="width:90px;height:90px;border-radius:10px;object-fit:cover;border:2px solid var(--primary);background:#fff;box-shadow:var(--shadow-sm);">
        </div>
        <div style="font-size:18px;color:var(--muted);">➔</div>
        <div style="text-align:center;">
          <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:5px;">👤 ẢNH HỒ SƠ SV</div>
          <img src="${escapeHtml(avatarImg)}" onerror="this.src='images/logo.png'" style="width:90px;height:90px;border-radius:10px;object-fit:cover;border:2px solid var(--border);background:#fff;box-shadow:var(--shadow-sm);">
        </div>
      </div>

      <!-- Thông tin sinh viên & phiên -->
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h4 style="margin:0;font-size:15px;font-weight:800;color:var(--text);">${escapeHtml(item.name)}</h4>
          ${statusBadge}
        </div>
        <div style="font-size:12px;color:var(--muted);font-family:'JetBrains Mono',monospace;">
          MSSV: <b>${escapeHtml(item.mssv)}</b> · Lớp: <b>${escapeHtml(item.className || '—')}</b>
        </div>
        <div style="font-size:12px;color:var(--text);border-top:1px dashed var(--border);padding-top:8px;margin-top:2px;">
          📅 <b>Thời gian quét:</b> ${escapeHtml(item.dayOfWeekStr)}, ${escapeHtml(item.dateFormatted)} vào lúc <b>${escapeHtml(item.timeFormatted)}</b>
        </div>
        <div style="font-size:12px;color:var(--muted);">
          📌 <b>Phiên điểm danh:</b> ${escapeHtml(item.sessionName || '—')}
        </div>
      </div>

      <!-- Thông số AI nhận diện -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div style="padding:10px;background:var(--surface-2);border-radius:8px;border:1px solid var(--border);text-align:center;">
          <div style="font-size:11px;color:var(--muted);font-weight:700;">🎯 ĐỘ KHỚP KHUÔN MẶT</div>
          <div style="font-size:18px;font-weight:800;color:var(--ok);margin-top:3px;">${item.confidencePct || 95}%</div>
        </div>
        <div style="padding:10px;background:var(--surface-2);border-radius:8px;border:1px solid var(--border);text-align:center;">
          <div style="font-size:11px;color:var(--muted);font-weight:700;">🛡️ XÁC THỰC NGƯỜI THẬT</div>
          <div style="font-size:18px;font-weight:800;color:var(--ok);margin-top:3px;">${item.livePct ? item.livePct + '%' : '98.5%'}</div>
        </div>
      </div>
    </div>
  `;

  modal.style.display = 'flex';
}

function closeFaceScanDetailModal() {
  const modal = document.getElementById('faceScanDetailModal');
  if (modal) modal.style.display = 'none';
}

function clearAdminRecentScans() {
  deleteAdminScans(true);
}

function playAdminSuccessBeep() {
  if (adminSoundMuted) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.22);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) { }
}

// Phát còi Buzzer trực tiếp trên mạch ESP32-S3 (Chân 14)
async function triggerEspBuzzer(type = 'success') {
  if (adminSoundMuted) return;
  const ipInput = document.getElementById('adminEspIpInput');
  let ip = cleanEspCamIp((ipInput ? ipInput.value.trim() : '') || localStorage.getItem('esp_cam_ip') || DEFAULT_ESP_CAM_IP);
  if (ip.includes(':')) {
    ip = ip.split(':')[0];
  }
  if (!ip) return;

  // Cổng 80 xử lý API HTTP, cổng 81 dành riêng cho luồng stream video
  const url80 = `http://${ip}/beep?type=${encodeURIComponent(type)}&_=${Date.now()}`;
  try {
    fetch(url80, { mode: 'no-cors' }).catch(() => { });
  } catch (e) { }
}

// Biến lưu ảnh khuôn mặt chưa nhận diện để đăng ký nhanh
let adminLastUnknownFaceDataUrl = null;

// Chức năng: Đăng ký nhanh khuôn mặt đang đứng trước camera cho sinh viên
function quickEnrollFromCurrentFeed() {
  if (!adminLastUnknownFaceDataUrl) {
    toast('warn', 'Chưa có ảnh', 'Chưa bắt được khuôn mặt từ luồng camera.');
    return;
  }
  openAdminFaceEnrollModal();
  setTimeout(() => {
    validateAndPreviewPendingPhoto(adminLastUnknownFaceDataUrl, `Chụp trực tiếp từ camera (${new Date().toLocaleTimeString('vi-VN')})`);
  }, 250);
}

// =====================================================================
// 8. BẢNG QUẢN LÝ DỮ LIỆU KHUÔN MẶT SINH VIÊN (KHU VỰC C)
// =====================================================================
let faceStudentFilter = 'all'; // 'all' | 'enrolled' | 'missing'

function setFaceStudentFilter(filter) {
  faceStudentFilter = filter;
  ['all', 'enrolled', 'missing'].forEach(f => {
    const btn = document.getElementById(`btnFaceFilter_${f}`);
    if (btn) {
      btn.className = (f === filter) ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    }
  });
  renderFaceStudentTable();
}

function renderFaceStudentTable() {
  const tbody = document.getElementById('faceStudentTableBody');
  const countEl = document.getElementById('faceStudentTableCount');
  const searchInput = document.getElementById('faceStudentSearchInput');
  if (!tbody) return;

  const q = (searchInput?.value || '').toLowerCase().trim();
  const db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');

  const list = (students || []).filter(s => {
    const label = `${s.mssv} - ${s.name}`;
    const hasFace = !!(db[label] && db[label].length > 0);

    if (faceStudentFilter === 'enrolled' && !hasFace) return false;
    if (faceStudentFilter === 'missing' && hasFace) return false;
    if (!q) return true;

    return s.mssv.toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
  });

  if (countEl) countEl.textContent = `${list.length} / ${(students || []).length} sinh viên`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted);font-style:italic;">Không tìm thấy sinh viên nào phù hợp với bộ lọc.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((s, idx) => {
    const label = `${s.mssv} - ${s.name}`;
    const faceVectors = db[label] || [];
    const hasFace = faceVectors.length > 0;
    const avatar = s.avatar || `images/faces/${s.mssv}.png`;
    const faceInfo = (typeof studentFaceDataMap !== 'undefined') ? studentFaceDataMap.get(s.mssv) : null;
    const updatedTime = faceInfo?.updated_at ? new Date(faceInfo.updated_at).toLocaleDateString('vi-VN') : '—';

    const statusBadge = hasFace
      ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:99px;background:var(--ok-bg);color:var(--ok);border:1px solid var(--ok-border);font-size:11px;font-weight:700;">🟢 Đã đăng ký (${faceVectors.length} ảnh)</span>`
      : `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:99px;background:var(--surface-2);color:var(--muted);border:1px solid var(--border);font-size:11px;font-weight:700;">⚪ Chưa có ảnh</span>`;

    return `
      <tr>
        <td style="color:var(--muted);font-size:11.5px;text-align:center;">${idx + 1}</td>
        <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--text);">${escapeHtml(s.mssv)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${escapeHtml(avatar)}" onerror="this.src='images/logo.png'" style="width:30px;height:30px;border-radius:50%;object-fit:cover;border:1px solid var(--border);flex-shrink:0;">
            <span style="font-weight:700;color:var(--text);">${escapeHtml(s.name)}</span>
          </div>
        </td>
        <td style="color:var(--muted);">${escapeHtml(s.class || '—')}</td>
        <td>${statusBadge}</td>
        <td style="color:var(--muted);font-size:11.5px;">${updatedTime}</td>
        <td style="text-align:right;">
          <button class="btn btn-secondary btn-sm" onclick="openAdminFaceEnrollModal('${escapeJsAttr(s.mssv)}')" style="font-size:11.5px;padding:4px 9px;">
            📁 Quản lý ảnh khuôn mặt
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// =====================================================================
// 9. MODAL QUẢN LÝ ẢNH KHUÔN MẶT THEO TỪNG MSSV (BẮT BUỘC)
// =====================================================================
async function openAdminFaceEnrollModal(targetMssv = '') {
  const modal = document.getElementById('adminFaceEnrollModal');
  if (!modal) return;

  const sel = document.getElementById('enrollStudentSelect');
  if (sel) {
    sel.innerHTML = '<option value="">-- Chọn sinh viên để quản lý hồ sơ khuôn mặt --</option>' +
      (students || []).map(s => {
        const db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
        const hasData = !!(db[`${s.mssv} - ${s.name}`]);
        const icon = hasData ? '🟢' : '⚪';
        return `<option value="${escapeHtml(s.mssv)}">${icon} ${escapeHtml(s.mssv)} - ${escapeHtml(s.name)}</option>`;
      }).join('');
  }

  // Chọn đúng sinh viên mục tiêu hoặc người đầu tiên
  const pickMssv = targetMssv || (students && students.length > 0 ? students[0].mssv : '');
  if (sel && pickMssv) {
    sel.value = pickMssv;
  }

  modal.style.display = 'flex';
  await onEnrollStudentChange();
}

function closeAdminFaceEnrollModal() {
  const modal = document.getElementById('adminFaceEnrollModal');
  if (modal) modal.style.display = 'none';
  stopEnrollCamera();
  clearPendingEnrollPhoto();
  clearBatchEnrollQueue();
}

async function onEnrollStudentChange() {
  const sel = document.getElementById('enrollStudentSelect');
  const mssv = sel?.value || '';
  enrollActiveMssv = mssv;
  enrollActiveStudent = (students || []).find(s => s.mssv === mssv) || null;

  clearPendingEnrollPhoto();
  clearBatchEnrollQueue();

  const avatarEl = document.getElementById('enrollStudentAvatar');
  const nameEl = document.getElementById('enrollStudentName');
  const metaEl = document.getElementById('enrollStudentMeta');
  const badgeEl = document.getElementById('enrollStatusBadge');
  const btnDelAll = document.getElementById('btnEnrollDeleteAll');

  if (!mssv || !enrollActiveStudent) {
    if (avatarEl) avatarEl.src = 'images/logo.png';
    if (nameEl) nameEl.textContent = 'Chưa chọn sinh viên';
    if (metaEl) metaEl.textContent = 'Vui lòng chọn MSSV từ danh sách trên';
    if (badgeEl) { badgeEl.textContent = '⚪ Chưa chọn'; badgeEl.style.color = 'var(--muted)'; }
    if (btnDelAll) btnDelAll.style.display = 'none';
    enrollPhotos = [];
    renderEnrollPhotoGrid();
    return;
  }

  const avatar = enrollActiveStudent.avatar || `images/faces/${mssv}.png`;
  if (avatarEl) avatarEl.src = avatar;
  if (nameEl) nameEl.textContent = enrollActiveStudent.name;
  if (metaEl) metaEl.textContent = `MSSV: ${mssv} · Lớp: ${enrollActiveStudent.class || '—'}`;

  // Tải danh sách ảnh từ Supabase student_face_data
  try {
    const { data, error } = await supabase.from('student_face_data')
      .select('descriptors, thumbnails, updated_at')
      .eq('mssv', mssv)
      .maybeSingle();

    enrollPhotos = [];
    if (!error && data) {
      const descs = data.descriptors || [];
      const thumbs = data.thumbnails || [];

      // Đồng bộ ảnh và vector
      for (let i = 0; i < Math.max(descs.length, thumbs.length); i++) {
        const thumb = thumbs[i];
        const desc = descs[i];
        if (thumb || desc) {
          enrollPhotos.push({
            id: `photo_${i + 1}`,
            url: typeof thumb === 'object' ? thumb.url : (thumb || avatar),
            label: typeof thumb === 'object' ? (thumb.label || `Ảnh ${i + 1}`) : `Ảnh khuôn mặt ${i + 1}`,
            descriptor: desc || null,
            created_at: data.updated_at
          });
        }
      }

      if (badgeEl) {
        badgeEl.textContent = `🟢 Đã đăng ký ${enrollPhotos.length} ảnh`;
        badgeEl.style.color = 'var(--ok)';
      }
      if (btnDelAll) btnDelAll.style.display = enrollPhotos.length > 0 ? 'inline-flex' : 'none';
    } else {
      if (badgeEl) {
        badgeEl.textContent = '⚪ Chưa có ảnh nào';
        badgeEl.style.color = 'var(--muted)';
      }
      if (btnDelAll) btnDelAll.style.display = 'none';
    }
  } catch (err) {
    console.error('Lỗi nạp ảnh sinh viên:', err);
  }

  renderEnrollPhotoGrid();
}

function renderEnrollPhotoGrid() {
  const container = document.getElementById('enrollPhotoGrid');
  const countBadge = document.getElementById('enrollPhotoCountBadge');
  if (!container) return;

  if (countBadge) countBadge.textContent = `${enrollPhotos.length} ảnh đã lưu`;

  if (enrollPhotos.length === 0) {
    container.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:28px 16px;background:var(--surface-2);border:1px dashed var(--border);border-radius:10px;color:var(--muted);">
        <div style="font-size:28px;margin-bottom:6px;">🖼️</div>
        <div style="font-size:13px;font-weight:700;color:var(--text);">Sinh viên này chưa có ảnh khuôn mặt nào</div>
        <div style="font-size:11.5px;margin-top:4px;">Hãy tải ảnh từ máy tính hoặc dùng camera chụp ảnh bên dưới để đăng ký nhận diện.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = enrollPhotos.map((p, idx) => {
    return `
      <div style="position:relative;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:6px;transition:all 0.15s ease;">
        <div style="position:relative;width:100%;height:110px;border-radius:8px;overflow:hidden;background:#000;cursor:pointer;" onclick="openPhotoLightbox('${escapeJsAttr(p.url)}', '${escapeJsAttr(p.label)}')">
          <img src="${escapeHtml(p.url)}" style="width:100%;height:100%;object-fit:cover;" alt="${escapeHtml(p.label)}">
          <span style="position:absolute;bottom:4px;right:4px;background:rgba(0,0,0,0.6);color:#fff;padding:2px 5px;border-radius:4px;font-size:10px;">🔍 Xem to</span>
        </div>
        <div style="font-size:11.5px;font-weight:700;color:var(--text);width:100%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
          ${escapeHtml(p.label)}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="deleteIndividualPhoto(${idx})" style="width:100%;font-size:11px;padding:3px 6px;color:var(--err);border-color:var(--err-border);">
          🗑 Xóa ảnh này
        </button>
      </div>
    `;
  }).join('');
}

// =====================================================================
// 10. THÊM ẢNH MỚI: TẢI TỪ MÁY TÍNH HOẶC CHỤP CAMERA
// =====================================================================
function setEnrollInputMode(mode) {
  const btnUpload = document.getElementById('btnEnrollModeUpload');
  const btnCam = document.getElementById('btnEnrollModeCamera');
  const boxUpload = document.getElementById('enrollUploadBox');
  const boxCam = document.getElementById('enrollCameraBox');

  if (mode === 'upload') {
    if (btnUpload) { btnUpload.className = 'btn btn-primary btn-sm'; }
    if (btnCam) { btnCam.className = 'btn btn-secondary btn-sm'; }
    if (boxUpload) boxUpload.style.display = 'block';
    if (boxCam) boxCam.style.display = 'none';
    stopEnrollCamera();
  } else {
    if (btnUpload) { btnUpload.className = 'btn btn-secondary btn-sm'; }
    if (btnCam) { btnCam.className = 'btn btn-primary btn-sm'; }
    if (boxUpload) boxUpload.style.display = 'none';
    if (boxCam) boxCam.style.display = 'block';
    startEnrollCamera();
  }
}

// =====================================================================
// XỬ LÝ TẢI LÊN NHIỀU ẢNH KHUÔN MẶT CÙNG LÚC (BATCH ENROLL)
// =====================================================================
let enrollBatchQueue = [];
let isBatchProcessing = false;

// Xử lý khi Admin chọn ảnh từ máy tính (Hỗ trợ 1 hoặc nhiều ảnh)
async function handleEnrollFileUpload(event) {
  const files = Array.from(event.target.files || []);
  if (!files || files.length === 0) return;

  if (!enrollActiveMssv) {
    toast('warn', 'Chưa chọn sinh viên', 'Vui lòng chọn sinh viên cần đăng ký khuôn mặt trước.');
    event.target.value = '';
    return;
  }

  // Ẩn preview đơn lẻ nếu đang mở
  const singlePreview = document.getElementById('enrollPreviewCard');
  if (singlePreview) singlePreview.style.display = 'none';

  // Hiển thị khung Batch
  const batchCard = document.getElementById('enrollBatchCard');
  if (batchCard) batchCard.style.display = 'block';

  // Gán danh sách ảnh vào hàng đợi
  enrollBatchQueue = files.map((file, idx) => ({
    id: 'batch_' + Date.now() + '_' + idx,
    file: file,
    name: file.name,
    status: 'pending', // 'pending' | 'processing' | 'valid' | 'invalid'
    msg: 'Đang xếp hàng chờ xử lý...',
    thumbUrl: '',
    descriptor: null,
    label: `Ảnh tải lên #${idx + 1}`
  }));

  renderBatchQueue();
  await processEnrollBatchQueue();
}

// Xử lý tuần tự từng ảnh trong hàng đợi bằng Face-API
async function processEnrollBatchQueue() {
  if (isBatchProcessing || enrollBatchQueue.length === 0) return;
  isBatchProcessing = true;

  const total = enrollBatchQueue.length;
  const progressText = document.getElementById('enrollBatchProgressText');
  const summaryText = document.getElementById('enrollBatchSummaryText');
  const progressBar = document.getElementById('enrollBatchProgressBar');
  const btnSaveBatch = document.getElementById('btnConfirmSaveBatchPhotos');

  if (btnSaveBatch) btnSaveBatch.disabled = true;

  for (let i = 0; i < total; i++) {
    const item = enrollBatchQueue[i];
    item.status = 'processing';
    item.msg = 'Đang phân tích khuôn mặt...';

    if (progressText) progressText.textContent = `${i + 1}/${total} ảnh`;
    if (summaryText) summaryText.textContent = `Đang trích xuất AI ảnh "${item.name}"...`;
    if (progressBar) progressBar.style.width = `${Math.round(((i + 1) / total) * 100)}%`;
    renderBatchQueue();

    try {
      // 1. Đọc file sang DataURL
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(item.file);
      });

      // 2. Tải vào thẻ Image
      const imgEl = new Image();
      await new Promise((resolve, reject) => {
        imgEl.onload = resolve;
        imgEl.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh'));
        imgEl.src = dataUrl;
      });

      // 3. Chạy phát hiện khuôn mặt với Face-API
      const detections = await faceapi.detectAllFaces(
        imgEl,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.22 })
      ).withFaceLandmarks(true).withFaceDescriptors();

      if (!detections || detections.length === 0) {
        item.status = 'invalid';
        item.msg = '❌ Không thấy khuôn mặt';
        item.thumbUrl = dataUrl;
      } else if (detections.length > 1) {
        item.status = 'invalid';
        item.msg = `⚠️ Thấy ${detections.length} khuôn mặt (chỉ chụp 1 người)`;
        item.thumbUrl = dataUrl;
      } else {
        const det = detections[0];
        const box = det.detection.box;

        if (box.width < 45 || box.height < 45) {
          item.status = 'invalid';
          item.msg = '⚠️ Mặt quá nhỏ hoặc mờ';
          item.thumbUrl = dataUrl;
        } else {
          // Cắt thumbnail 120x120 quanh box khuôn mặt
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = 120;
          thumbCanvas.height = 120;
          const tCtx = thumbCanvas.getContext('2d');
          const pad = 0.35;
          const cx = box.x + box.width / 2;
          const cy = box.y + box.height / 2;
          const size = Math.max(box.width, box.height) * (1 + pad);
          const sx = Math.max(0, cx - size / 2);
          const sy = Math.max(0, cy - size / 2);
          const sw = Math.min(size, imgEl.width - sx);
          const sh = Math.min(size, imgEl.height - sy);

          tCtx.fillStyle = '#ffffff';
          tCtx.fillRect(0, 0, 120, 120);
          tCtx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, 120, 120);
          const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.88);

          item.status = 'valid';
          item.msg = '✅ Hợp lệ (Vector 128D)';
          item.thumbUrl = thumbUrl;
          item.descriptor = Array.from(det.descriptor);

          // Tự động gán nhãn góc độ theo số thứ tự
          const angleLabels = ['Chính diện', 'Nghiêng trái 15°', 'Nghiêng phải 15°', 'Cúi/Ngẩng/Cười', 'Góc bổ sung'];
          item.label = angleLabels[i] || `Ảnh tải lên #${i + 1}`;
        }
      }
    } catch (err) {
      console.error(`Lỗi xử lý ảnh [${item.name}]:`, err);
      item.status = 'invalid';
      item.msg = '❌ Lỗi đọc ảnh';
    }

    renderBatchQueue();
    // Chờ 1 chút để UI mượt mà
    await new Promise(r => setTimeout(r, 60));
  }

  isBatchProcessing = false;

  // Tổng kết sau khi xử lý xong
  const validCount = enrollBatchQueue.filter(i => i.status === 'valid').length;
  const invalidCount = enrollBatchQueue.filter(i => i.status === 'invalid').length;

  if (summaryText) {
    summaryText.innerHTML = `Hoàn tất phân tích: <b style="color:var(--ok);">${validCount} ảnh hợp lệ</b> • <span style="color:var(--err);">${invalidCount} ảnh không đạt</span>`;
  }

  if (btnSaveBatch) {
    if (validCount > 0) {
      btnSaveBatch.disabled = false;
      btnSaveBatch.textContent = `💾 Lưu tất cả ảnh hợp lệ (${validCount} ảnh) vào hồ sơ`;
    } else {
      btnSaveBatch.disabled = true;
      btnSaveBatch.textContent = '❌ Không có ảnh nào đạt chuẩn';
    }
  }
}

// Hiển thị lưới danh sách ảnh trong Batch Queue
function renderBatchQueue() {
  const grid = document.getElementById('enrollBatchGrid');
  if (!grid) return;

  if (enrollBatchQueue.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:16px;color:var(--muted);font-size:12px;">Chưa có ảnh nào được chọn.</div>';
    return;
  }

  grid.innerHTML = enrollBatchQueue.map((item, idx) => {
    let borderColor = 'var(--border)';
    let badgeColor = 'var(--muted)';
    let badgeBg = 'var(--surface-2)';

    if (item.status === 'valid') {
      borderColor = 'var(--ok)';
      badgeColor = '#059669';
      badgeBg = '#dcfce7';
    } else if (item.status === 'invalid') {
      borderColor = 'var(--err)';
      badgeColor = '#dc2626';
      badgeBg = '#fee2e2';
    } else if (item.status === 'processing') {
      borderColor = 'var(--primary)';
      badgeColor = 'var(--primary)';
      badgeBg = 'var(--primary-soft)';
    }

    const thumbHtml = item.thumbUrl
      ? `<img src="${item.thumbUrl}" style="width:100%;height:100px;object-fit:cover;border-radius:6px;display:block;">`
      : `<div style="width:100%;height:100px;display:grid;place-items:center;background:var(--surface-2);color:var(--muted);font-size:22px;">🖼️</div>`;

    return `
      <div style="position:relative;background:var(--surface);border:2px solid ${borderColor};border-radius:8px;padding:6px;display:flex;flex-direction:column;gap:5px;transition:all 0.15s ease;">
        ${thumbHtml}
        <div style="font-size:11px;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(item.name)}">
          ${escapeHtml(item.name)}
        </div>
        <div style="font-size:10px;font-weight:800;padding:2px 6px;border-radius:4px;color:${badgeColor};background:${badgeBg};text-align:center;line-height:1.3;">
          ${item.msg}
        </div>
        <button type="button" onclick="removeBatchItem(${idx})" title="Xóa ảnh này khỏi danh sách" style="position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,0.6);color:#fff;border:none;font-size:11px;font-weight:800;cursor:pointer;display:grid;place-items:center;">
          ✕
        </button>
      </div>
    `;
  }).join('');
}

// Xóa 1 ảnh khỏi hàng đợi Batch
function removeBatchItem(idx) {
  if (idx < 0 || idx >= enrollBatchQueue.length) return;
  enrollBatchQueue.splice(idx, 1);
  renderBatchQueue();

  const validCount = enrollBatchQueue.filter(i => i.status === 'valid').length;
  const btnSaveBatch = document.getElementById('btnConfirmSaveBatchPhotos');
  const summaryText = document.getElementById('enrollBatchSummaryText');

  if (summaryText) {
    summaryText.innerHTML = `Còn lại: <b style="color:var(--ok);">${validCount} ảnh hợp lệ</b>`;
  }
  if (btnSaveBatch) {
    if (validCount > 0) {
      btnSaveBatch.disabled = false;
      btnSaveBatch.textContent = `💾 Lưu tất cả ảnh hợp lệ (${validCount} ảnh) vào hồ sơ`;
    } else {
      btnSaveBatch.disabled = true;
      btnSaveBatch.textContent = '❌ Không có ảnh nào đạt chuẩn';
    }
  }

  if (enrollBatchQueue.length === 0) {
    clearBatchEnrollQueue();
  }
}

// Dọn sạch hàng đợi Batch
function clearBatchEnrollQueue() {
  enrollBatchQueue = [];
  isBatchProcessing = false;
  const batchCard = document.getElementById('enrollBatchCard');
  const fileInput = document.getElementById('enrollFileInput');
  if (batchCard) batchCard.style.display = 'none';
  if (fileInput) fileInput.value = '';
}

// XÁC NHẬN LƯU TẤT CẢ ẢNH HỢP LỆ VÀO SUPABASE VÀ LOCALSTORAGE
async function confirmSaveBatchPhotos() {
  if (!enrollActiveMssv) {
    toast('warn', 'Chưa chọn sinh viên', 'Vui lòng chọn sinh viên cần đăng ký.');
    return;
  }

  const validItems = enrollBatchQueue.filter(i => i.status === 'valid' && i.descriptor);
  if (validItems.length === 0) {
    toast('warn', 'Không có ảnh hợp lệ', 'Vui lòng chọn ảnh chụp rõ mặt để hệ thống trích xuất vector.');
    return;
  }

  const btnSaveBatch = document.getElementById('btnConfirmSaveBatchPhotos');
  if (btnSaveBatch) {
    btnSaveBatch.disabled = true;
    btnSaveBatch.textContent = `⏳ Đang lưu ${validItems.length} ảnh vào máy chủ...`;
  }

  try {
    // Đưa tất cả ảnh hợp lệ vào enrollPhotos
    validItems.forEach(item => {
      enrollPhotos.push({
        url: item.thumbUrl,
        label: item.label || `Ảnh ${enrollPhotos.length + 1}`,
        descriptor: item.descriptor,
        created_at: new Date().toISOString()
      });
    });

    const descriptors = enrollPhotos.map(p => p.descriptor).filter(Boolean);
    const thumbnails = enrollPhotos.map(p => ({ url: p.url, label: p.label }));

    // 1. Lưu lên Supabase student_face_data
    const { error } = await supabase.from('student_face_data').upsert({
      mssv: enrollActiveMssv,
      descriptors: descriptors,
      thumbnails: thumbnails,
      updated_at: new Date().toISOString()
    }, { onConflict: 'mssv' });

    if (error) throw error;

    // 2. Cập nhật bộ nhớ cục bộ
    const st = enrollActiveStudent;
    const label = `${enrollActiveMssv} - ${st ? st.name : enrollActiveMssv}`;
    let db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
    let tdb = JSON.parse(localStorage.getItem('face_thumbnails_db') || '{}');

    db[label] = descriptors;
    tdb[label] = thumbnails;
    localStorage.setItem('face_descriptors_db', JSON.stringify(db));
    localStorage.setItem('face_thumbnails_db', JSON.stringify(tdb));

    if (typeof studentFaceDataMap !== 'undefined') {
      studentFaceDataMap.set(enrollActiveMssv, {
        count: descriptors.length,
        thumbnails: thumbnails,
        updated_at: new Date().toISOString()
      });
    }

    // 3. Tải lại FaceMatcher nhận diện tức thì
    reloadAdminFaceMatcher();
    updateAdminFaceKpi();
    renderFaceStudentTable();
    renderEnrollPhotoGrid();

    const badgeEl = document.getElementById('enrollStatusBadge');
    if (badgeEl) {
      badgeEl.textContent = `🟢 Đã đăng ký ${enrollPhotos.length} ảnh`;
      badgeEl.style.color = 'var(--ok)';
    }
    const btnDelAll = document.getElementById('btnEnrollDeleteAll');
    if (btnDelAll) btnDelAll.style.display = 'inline-flex';

    clearBatchEnrollQueue();
    toast('ok', `Đã lưu ${validItems.length} ảnh khuôn mặt!`, `Hồ sơ ${label} hiện có ${descriptors.length} vector nhận diện.`);
  } catch (err) {
    console.error('Lỗi lưu Batch ảnh:', err);
    toast('err', 'Lỗi lưu dữ liệu', err.message);
  } finally {
    if (btnSaveBatch) {
      btnSaveBatch.disabled = false;
      btnSaveBatch.textContent = '💾 Lưu tất cả ảnh hợp lệ vào hồ sơ';
    }
  }
}

// Chụp ảnh từ Camera trong Modal
async function startEnrollCamera() {
  stopEnrollCamera();
  const video = document.getElementById('enrollModalVideo');
  if (!video) return;

  try {
    enrollWebcamStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
    });
    video.srcObject = enrollWebcamStream;
    await video.play();
  } catch (err) {
    toast('err', 'Không thể mở Camera', err.message);
  }
}

function stopEnrollCamera() {
  if (enrollWebcamStream) {
    enrollWebcamStream.getTracks().forEach(t => t.stop());
    enrollWebcamStream = null;
  }
  const video = document.getElementById('enrollModalVideo');
  if (video) video.srcObject = null;
}

async function captureFromEnrollCamera() {
  const video = document.getElementById('enrollModalVideo');
  if (!video || !video.videoWidth) {
    toast('warn', 'Camera chưa sẵn sàng', 'Vui lòng chờ camera hiển thị khung hình.');
    return;
  }

  const c = document.createElement('canvas');
  c.width = video.videoWidth;
  c.height = video.videoHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(video, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL('image/jpeg', 0.9);

  await validateAndPreviewPendingPhoto(dataUrl, `Chụp lúc ${new Date().toLocaleTimeString('vi-VN')}`);
}

// KIỂM TRA TÍNH HỢP LỆ CỦA ẢNH TRƯỚC KHI LƯU
async function validateAndPreviewPendingPhoto(dataUrl, label) {
  const previewBox = document.getElementById('enrollPreviewCard');
  const previewImg = document.getElementById('enrollPreviewImg');
  const statusEl = document.getElementById('enrollPreviewStatus');
  const btnConfirm = document.getElementById('btnConfirmSavePendingPhoto');

  if (previewBox) previewBox.style.display = 'block';
  if (previewImg) previewImg.src = dataUrl;
  if (statusEl) {
    statusEl.textContent = '⏳ Đang phân tích khuôn mặt bằng Face-API...';
    statusEl.style.color = 'var(--primary)';
  }
  if (btnConfirm) btnConfirm.disabled = true;

  try {
    const imgEl = new Image();
    await new Promise((resolve, reject) => {
      imgEl.onload = resolve;
      imgEl.onerror = () => reject(new Error('Không thể đọc dữ liệu ảnh'));
      imgEl.src = dataUrl;
    });

    // Phát hiện khuôn mặt
    const detections = await faceapi.detectAllFaces(
      imgEl,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.22 })
    ).withFaceLandmarks(true).withFaceDescriptors();

    if (!detections || detections.length === 0) {
      if (statusEl) {
        statusEl.textContent = '❌ Không phát hiện khuôn mặt nào trong ảnh! Vui lòng chọn ảnh chụp rõ mặt, đủ ánh sáng và không bị che khuất.';
        statusEl.style.color = 'var(--err)';
      }
      enrollPendingPhoto = null;
      return;
    }

    if (detections.length > 1) {
      if (statusEl) {
        statusEl.textContent = `⚠️ Phát hiện ${detections.length} khuôn mặt trong ảnh! Vui lòng chỉ chọn ảnh chụp một mình sinh viên.`;
        statusEl.style.color = 'var(--warn)';
      }
      enrollPendingPhoto = null;
      return;
    }

    const det = detections[0];
    const box = det.detection.box;

    if (box.width < 50 || box.height < 50) {
      if (statusEl) {
        statusEl.textContent = '⚠️ Khuôn mặt trong ảnh quá nhỏ. Vui lòng chọn ảnh có khuôn mặt chiếm phần lớn khung hình.';
        statusEl.style.color = 'var(--warn)';
      }
      enrollPendingPhoto = null;
      return;
    }

    // Hợp lệ: Tạo thumbnail 120x120 crop quanh mặt
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 120;
    thumbCanvas.height = 120;
    const tCtx = thumbCanvas.getContext('2d');
    const pad = 0.35;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const size = Math.max(box.width, box.height) * (1 + pad);
    const sx = Math.max(0, cx - size / 2);
    const sy = Math.max(0, cy - size / 2);
    const sw = Math.min(size, imgEl.width - sx);
    const sh = Math.min(size, imgEl.height - sy);

    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, 120, 120);
    tCtx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, 120, 120);
    const thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.88);

    enrollPendingPhoto = {
      url: thumbUrl,
      label: label || `Ảnh ${enrollPhotos.length + 1}`,
      descriptor: Array.from(det.descriptor),
      created_at: new Date().toISOString()
    };

    if (statusEl) {
      statusEl.textContent = '✅ Khuôn mặt hợp lệ! Vector 128D trích xuất thành công. Bấm nút bên dưới để lưu.';
      statusEl.style.color = 'var(--ok)';
    }
    if (btnConfirm) btnConfirm.disabled = false;
  } catch (err) {
    console.error('Lỗi kiểm tra ảnh:', err);
    if (statusEl) {
      statusEl.textContent = '❌ Lỗi xử lý ảnh: ' + err.message;
      statusEl.style.color = 'var(--err)';
    }
    enrollPendingPhoto = null;
  }
}

function clearPendingEnrollPhoto() {
  enrollPendingPhoto = null;
  const previewBox = document.getElementById('enrollPreviewCard');
  const previewImg = document.getElementById('enrollPreviewImg');
  const fileInput = document.getElementById('enrollFileInput');
  if (previewBox) previewBox.style.display = 'none';
  if (previewImg) {
    previewImg.removeAttribute('src');
    previewImg.style.display = 'none';
  }
  if (fileInput) fileInput.value = '';
}

// Xác nhận lưu ảnh vừa kiểm tra vào Supabase
async function confirmSavePendingPhoto() {
  if (!enrollActiveMssv || !enrollPendingPhoto) return;

  const btnConfirm = document.getElementById('btnConfirmSavePendingPhoto');
  if (btnConfirm) { btnConfirm.disabled = true; btnConfirm.textContent = '⏳ Đang lưu...'; }

  try {
    enrollPhotos.push(enrollPendingPhoto);

    // Chuẩn bị dữ liệu cập nhật
    const descriptors = enrollPhotos.map(p => p.descriptor).filter(Boolean);
    const thumbnails = enrollPhotos.map(p => ({ url: p.url, label: p.label }));

    const { error } = await supabase.from('student_face_data').upsert({
      mssv: enrollActiveMssv,
      descriptors: descriptors,
      thumbnails: thumbnails,
      updated_at: new Date().toISOString()
    }, { onConflict: 'mssv' });

    if (error) throw error;

    // Cập nhật bộ nhớ cục bộ
    const st = enrollActiveStudent;
    const label = `${enrollActiveMssv} - ${st ? st.name : enrollActiveMssv}`;
    let db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
    let tdb = JSON.parse(localStorage.getItem('face_thumbnails_db') || '{}');

    db[label] = descriptors;
    tdb[label] = thumbnails;
    localStorage.setItem('face_descriptors_db', JSON.stringify(db));
    localStorage.setItem('face_thumbnails_db', JSON.stringify(tdb));

    if (typeof studentFaceDataMap !== 'undefined') {
      studentFaceDataMap.set(enrollActiveMssv, {
        count: descriptors.length,
        thumbnails: thumbnails,
        updated_at: new Date().toISOString()
      });
    }

    reloadAdminFaceMatcher();
    updateAdminFaceKpi();
    renderFaceStudentTable();
    renderEnrollPhotoGrid();

    const badgeEl = document.getElementById('enrollStatusBadge');
    if (badgeEl) {
      badgeEl.textContent = `🟢 Đã đăng ký ${enrollPhotos.length} ảnh`;
      badgeEl.style.color = 'var(--ok)';
    }
    const btnDelAll = document.getElementById('btnEnrollDeleteAll');
    if (btnDelAll) btnDelAll.style.display = 'inline-flex';

    clearPendingEnrollPhoto();
    toast('ok', 'Đã lưu ảnh khuôn mặt', `Đã thêm ảnh mới cho sinh viên ${label} thành công.`);
  } catch (err) {
    console.error('Lỗi lưu ảnh:', err);
    toast('err', 'Lỗi lưu Server', err.message);
  } finally {
    if (btnConfirm) { btnConfirm.disabled = false; btnConfirm.textContent = '💾 Lưu ảnh này vào hồ sơ'; }
  }
}

// Xóa 1 ảnh riêng lẻ
async function deleteIndividualPhoto(idx) {
  if (idx < 0 || idx >= enrollPhotos.length) return;
  const targetPhoto = enrollPhotos[idx];

  if (!confirm(`Bạn có chắc muốn XÓA ảnh "${targetPhoto.label}" khỏi hồ sơ của sinh viên này?`)) {
    return;
  }

  enrollPhotos.splice(idx, 1);

  try {
    const descriptors = enrollPhotos.map(p => p.descriptor).filter(Boolean);
    const thumbnails = enrollPhotos.map(p => ({ url: p.url, label: p.label }));

    if (descriptors.length === 0) {
      // Nếu không còn ảnh nào -> xóa hẳn row
      await supabase.from('student_face_data').delete().eq('mssv', enrollActiveMssv);
    } else {
      await supabase.from('student_face_data').upsert({
        mssv: enrollActiveMssv,
        descriptors: descriptors,
        thumbnails: thumbnails,
        updated_at: new Date().toISOString()
      }, { onConflict: 'mssv' });
    }

    // Cập nhật bộ nhớ
    const st = enrollActiveStudent;
    const label = `${enrollActiveMssv} - ${st ? st.name : enrollActiveMssv}`;
    let db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
    let tdb = JSON.parse(localStorage.getItem('face_thumbnails_db') || '{}');

    if (descriptors.length === 0) {
      delete db[label];
      delete tdb[label];
      if (typeof studentFaceDataMap !== 'undefined') studentFaceDataMap.delete(enrollActiveMssv);
    } else {
      db[label] = descriptors;
      tdb[label] = thumbnails;
      if (typeof studentFaceDataMap !== 'undefined') {
        studentFaceDataMap.set(enrollActiveMssv, { count: descriptors.length, thumbnails, updated_at: new Date().toISOString() });
      }
    }

    localStorage.setItem('face_descriptors_db', JSON.stringify(db));
    localStorage.setItem('face_thumbnails_db', JSON.stringify(tdb));

    reloadAdminFaceMatcher();
    updateAdminFaceKpi();
    renderFaceStudentTable();
    renderEnrollPhotoGrid();

    const badgeEl = document.getElementById('enrollStatusBadge');
    if (badgeEl) {
      badgeEl.textContent = descriptors.length > 0 ? `🟢 Đã đăng ký ${descriptors.length} ảnh` : '⚪ Chưa có ảnh';
      badgeEl.style.color = descriptors.length > 0 ? 'var(--ok)' : 'var(--muted)';
    }

    toast('ok', 'Đã xóa ảnh', `Đã xóa ảnh và cập nhật lại bộ nhận diện AI.`);
  } catch (err) {
    toast('err', 'Lỗi xóa ảnh', err.message);
  }
}

// Xóa toàn bộ dữ liệu khuôn mặt của sinh viên
async function deleteEnrollStudentFromServer() {
  if (!enrollActiveMssv) return;
  const name = enrollActiveStudent?.name || enrollActiveMssv;

  if (!confirm(`CẢNH BÁO: Bạn có chắc chắn muốn XÓA TOÀN BỘ dữ liệu khuôn mặt của sinh viên ${name} (${enrollActiveMssv}) khỏi Server?`)) {
    return;
  }

  try {
    const { error } = await supabase.from('student_face_data').delete().eq('mssv', enrollActiveMssv);
    if (error) throw error;

    const label = `${enrollActiveMssv} - ${name}`;
    let db = JSON.parse(localStorage.getItem('face_descriptors_db') || '{}');
    let tdb = JSON.parse(localStorage.getItem('face_thumbnails_db') || '{}');
    delete db[label];
    delete tdb[label];
    localStorage.setItem('face_descriptors_db', JSON.stringify(db));
    localStorage.setItem('face_thumbnails_db', JSON.stringify(tdb));

    if (typeof studentFaceDataMap !== 'undefined') studentFaceDataMap.delete(enrollActiveMssv);

    reloadAdminFaceMatcher();
    updateAdminFaceKpi();
    renderFaceStudentTable();

    enrollPhotos = [];
    renderEnrollPhotoGrid();

    const badgeEl = document.getElementById('enrollStatusBadge');
    if (badgeEl) { badgeEl.textContent = '⚪ Chưa có ảnh'; badgeEl.style.color = 'var(--muted)'; }
    const btnDelAll = document.getElementById('btnEnrollDeleteAll');
    if (btnDelAll) btnDelAll.style.display = 'none';

    toast('ok', 'Đã xóa sạch', `Đã xóa toàn bộ dữ liệu khuôn mặt của ${name}.`);
  } catch (err) {
    toast('err', 'Lỗi xóa', err.message);
  }
}

// Xem ảnh lớn (Lightbox)
function openPhotoLightbox(url, title) {
  let modal = document.getElementById('facePhotoLightboxModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'facePhotoLightboxModal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(15,23,42,0.8);backdrop-filter:blur(6px);z-index:99999;align-items:center;justify-content:center;padding:20px;';
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    modal.innerHTML = `
      <div style="background:#fff;border-radius:14px;padding:16px;max-width:500px;width:100%;box-shadow:0 20px 40px rgba(0,0,0,0.3);position:relative;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h4 id="faceLightboxTitle" style="margin:0;font-size:14px;font-weight:700;color:var(--text);">Xem ảnh khuôn mặt</h4>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('facePhotoLightboxModal').style.display='none'" style="padding:2px 8px;font-size:13px;">✕</button>
        </div>
        <img id="faceLightboxImg" src="" style="width:100%;max-height:420px;object-fit:contain;border-radius:8px;border:1px solid var(--border);">
      </div>
    `;
    document.body.appendChild(modal);
  }
  document.getElementById('faceLightboxTitle').textContent = title || 'Ảnh khuôn mặt sinh viên';
  document.getElementById('faceLightboxImg').src = url;
  modal.style.display = 'flex';
}

// Bật/tắt toàn màn hình
function toggleAdminFaceFullscreen() {
  const target = document.getElementById('view-face-cam');
  if (!target) return;
  if (!document.fullscreenElement) {
    if (target.requestFullscreen) target.requestFullscreen();
    else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
  }
}

