const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const adminHtml = fs.readFileSync('admin.html', 'utf8');
const studentsJs = fs.readFileSync('js/admin/admin.students.js', 'utf8');
const tasksJs = fs.readFileSync('js/admin/admin.tasks.js', 'utf8');

function extractBlock(source, startRegex, endRegex, label) {
  const startMatch = source.match(startRegex);
  assert.ok(startMatch, `Missing start marker for ${label}`);
  const startIdx = startMatch.index;
  const rest = source.slice(startIdx);
  const endMatch = rest.match(endRegex);
  assert.ok(endMatch, `Missing end marker for ${label}`);
  return rest.slice(0, endMatch.index + endMatch[0].length);
}

// ============================================================================
// (d) DOM IDs, legacy cleanup, cache-busters, RPC names, and JS syntax checks
// ============================================================================
assert.doesNotMatch(
  adminHtml,
  /id="autoSessionConfigCard"/,
  'Legacy #autoSessionConfigCard must be removed from admin.html'
);

const requiredIds = [
  'scheduledSessionsCard',
  'schedDate',
  'schedName',
  'schedOpenTime',
  'schedStartTime',
  'schedCheckoutTime',
  'schedCloseTime',
  'scheduledSessionsList',
  'btnToggleCheckoutPhase'
];
for (const id of requiredIds) {
  assert.match(
    adminHtml,
    new RegExp(`id="${id}"`),
    `admin.html must contain element with id="${id}"`
  );
}

assert.match(
  adminHtml,
  /<button[^>]*class="filter"[^>]*data-status="not_checked_out"[^>]*>[\s\S]*?Chưa Checkout[\s\S]*?<span class="count">0<\/span><\/button>/,
  'admin.html #filters must include the not_checked_out filter button'
);

// Verify #btnToggleCheckoutPhase is right next to #btnCloseSession
const toggleIdx = adminHtml.indexOf('id="btnToggleCheckoutPhase"');
const closeIdx = adminHtml.indexOf('id="btnCloseSession"');
assert.ok(toggleIdx > 0 && closeIdx > toggleIdx && (closeIdx - toggleIdx) < 400,
  '#btnToggleCheckoutPhase must be placed right next to #btnCloseSession');

// Verify cache-busters bumped
assert.match(adminHtml, /js\/admin\/admin\.tasks\.js\?v=([7-9]|\d{2,})/, 'admin.html must bump admin.tasks.js>=v7');
assert.match(adminHtml, /js\/admin\/admin\.students\.js\?v=([6-9]|\d{2,})/, 'admin.html must bump admin.students.js>=v6');

// Verify backend RPC contract names are wired
for (const rpcName of [
  'admin_list_scheduled_sessions',
  'admin_create_scheduled_session',
  'admin_delete_scheduled_session',
  'admin_set_session_phase'
]) {
  assert.match(studentsJs, new RegExp(`['"]${rpcName}['"]`), `admin.students.js must call RPC ${rpcName}`);
}
assert.match(tasksJs, /['"]admin_manual_checkout['"]/, 'admin.tasks.js must call RPC admin_manual_checkout');

// Verify syntax via node --check
execFileSync(process.execPath, ['--check', 'js/admin/admin.tasks.js'], { stdio: 'pipe' });
execFileSync(process.execPath, ['--check', 'js/admin/admin.students.js'], { stdio: 'pipe' });

// ============================================================================
// (a) & (b) Preset time calculations, +07:00 ISO conversion & client validation
// ============================================================================
const scheduledHelperBlock = extractBlock(
  studentsJs,
  /const SCHEDULED_SHIFT_PRESETS\s*=/,
  /function classifyScheduledSessionItem[\s\S]*?\n\}/,
  'scheduled session preset, validation, and status classification helpers'
);

const schedCtx = { Date, Number, String, Object };
vm.runInNewContext(scheduledHelperBlock, schedCtx);

assert.equal(typeof schedCtx.buildVnIsoTimestamp, 'function', 'buildVnIsoTimestamp must be defined');
assert.equal(typeof schedCtx.buildScheduledPresetPayload, 'function', 'buildScheduledPresetPayload must be defined');
assert.equal(typeof schedCtx.validateScheduledSessionTimes, 'function', 'validateScheduledSessionTimes must be defined');
assert.equal(typeof schedCtx.classifyScheduledSessionItem, 'function', 'classifyScheduledSessionItem must be defined');

// Status classification for scheduled / opened / closed / cancelled
const stScheduled = schedCtx.classifyScheduledSessionItem({ status: 'scheduled', opened_session_id: null });
assert.equal(stScheduled.visible, true);
assert.equal(stScheduled.active, true);
assert.equal(stScheduled.state, 'scheduled');
assert.equal(stScheduled.label, '⏳ Chờ mở');
assert.equal(stScheduled.canDelete, true);

const stOpenedRunning = schedCtx.classifyScheduledSessionItem({ status: 'opened', opened_session_id: 'sid-1', session_is_open: true });
assert.equal(stOpenedRunning.visible, true);
assert.equal(stOpenedRunning.active, true);
assert.equal(stOpenedRunning.state, 'running');
assert.equal(stOpenedRunning.label, '🟢 Đang chạy');

const stOpenedClosed = schedCtx.classifyScheduledSessionItem({ status: 'opened', opened_session_id: 'sid-2', session_is_open: false });
assert.equal(stOpenedClosed.visible, true);
assert.equal(stOpenedClosed.active, false);
assert.equal(stOpenedClosed.state, 'closed');
assert.equal(stOpenedClosed.label, '✅ Đã đóng');
assert.equal(stOpenedClosed.canDelete, false);

const stClosedWithSessionId = schedCtx.classifyScheduledSessionItem({ status: 'closed', opened_session_id: 'sid-3', session_is_open: false });
assert.equal(stClosedWithSessionId.visible, true);
assert.equal(stClosedWithSessionId.active, false);
assert.equal(stClosedWithSessionId.state, 'closed');
assert.equal(stClosedWithSessionId.label, '✅ Đã đóng');
assert.equal(stClosedWithSessionId.canDelete, false);

const stCancelledWithSessionId = schedCtx.classifyScheduledSessionItem({ status: 'cancelled', opened_session_id: 'sid-4', session_is_open: false });
assert.equal(stCancelledWithSessionId.visible, false, 'Cancelled schedules must be hidden from list');
assert.equal(stCancelledWithSessionId.active, false, 'Cancelled schedules must not count as active');
assert.equal(stCancelledWithSessionId.canDelete, false);

assert.doesNotMatch(
  studentsJs,
  /Boolean\(item\.opened_session_id\)/,
  'loadScheduledSessions must not infer running state from Boolean(item.opened_session_id)'
);

// (a) Morning / Afternoon / Evening preset calculations & +07:00 ISO format
const testDate = '2026-12-10';
const morning = schedCtx.buildScheduledPresetPayload(testDate, 'morning');
assert.equal(morning.p_shift_code, 'morning');
assert.equal(morning.p_open_at, '2026-12-10T07:45:00+07:00');
assert.equal(morning.p_shift_start_at, '2026-12-10T08:00:00+07:00');
assert.equal(morning.p_checkout_start_at, '2026-12-10T11:00:00+07:00');
assert.equal(morning.p_close_at, '2026-12-10T13:15:00+07:00');
assert.match(morning.p_name, /Sáng/);

const afternoon = schedCtx.buildScheduledPresetPayload(testDate, 'afternoon');
assert.equal(afternoon.p_shift_code, 'afternoon');
assert.equal(afternoon.p_open_at, '2026-12-10T13:15:00+07:00');
assert.equal(afternoon.p_shift_start_at, '2026-12-10T13:30:00+07:00');
assert.equal(afternoon.p_checkout_start_at, '2026-12-10T16:30:00+07:00');
assert.equal(afternoon.p_close_at, '2026-12-10T17:15:00+07:00');
assert.match(afternoon.p_name, /Chiều/);

const evening = schedCtx.buildScheduledPresetPayload(testDate, 'evening');
assert.equal(evening.p_shift_code, 'evening');
assert.equal(evening.p_open_at, '2026-12-10T17:15:00+07:00');
assert.equal(evening.p_shift_start_at, '2026-12-10T17:30:00+07:00');
assert.equal(evening.p_checkout_start_at, '2026-12-10T20:30:00+07:00');
assert.equal(evening.p_close_at, '2026-12-10T21:30:00+07:00');
assert.match(evening.p_name, /Tối/);

for (const preset of [morning, afternoon, evening]) {
  const res = schedCtx.validateScheduledSessionTimes({
    openAt: preset.p_open_at,
    shiftStartAt: preset.p_shift_start_at,
    checkoutStartAt: preset.p_checkout_start_at,
    closeAt: preset.p_close_at
  });
  assert.equal(res.ok, true, `Preset ${preset.p_shift_code} must pass validation`);
}

// (b) Client validation rejects invalid time orders
assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '2026-12-10T08:15:00+07:00',
    shiftStartAt: '2026-12-10T08:00:00+07:00',
    checkoutStartAt: '2026-12-10T11:00:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  false,
  'Must reject openAt > shiftStartAt'
);

assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '2026-12-10T07:45:00+07:00',
    shiftStartAt: '2026-12-10T11:00:00+07:00',
    checkoutStartAt: '2026-12-10T11:00:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  false,
  'Must reject shiftStartAt >= checkoutStartAt'
);

assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '2026-12-10T07:45:00+07:00',
    shiftStartAt: '2026-12-10T08:00:00+07:00',
    checkoutStartAt: '2026-12-10T13:15:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  false,
  'Must reject checkoutStartAt >= closeAt'
);

assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '2026-12-10T07:45:00+07:00',
    shiftStartAt: '2026-12-10T08:00:00+07:00',
    checkoutStartAt: '2026-12-10T14:00:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  false,
  'Must reject checkoutStartAt > closeAt'
);

assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '',
    shiftStartAt: '2026-12-10T08:00:00+07:00',
    checkoutStartAt: '2026-12-10T11:00:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  false,
  'Must reject empty timestamp'
);

assert.equal(
  schedCtx.validateScheduledSessionTimes({
    openAt: '2026-12-10T08:00:00+07:00',
    shiftStartAt: '2026-12-10T08:00:00+07:00',
    checkoutStartAt: '2026-12-10T11:00:00+07:00',
    closeAt: '2026-12-10T13:15:00+07:00'
  }).ok,
  true,
  'Should allow openAt === shiftStartAt when shiftStartAt < checkoutStartAt < closeAt'
);

// ============================================================================
// (c) not_checked_out filter, count logic & 1-tap ✓ CO button in admin.tasks.js
// ============================================================================
const statsAndTableBlock = extractBlock(
  tasksJs,
  /function isStudentNotCheckedOut\(/,
  /function renderTable\(\)\s*\{[\s\S]*?\n\}/,
  'updateStats and renderTable block'
);

const countsMap = {
  all: { textContent: '' },
  present: { textContent: '' },
  late: { textContent: '' },
  not_checked_out: { textContent: '' },
  absent: { textContent: '' },
  excused: { textContent: '' }
};
const domNodes = {
  studentTbody: { innerHTML: '' },
  pagerInfo: { innerHTML: '' },
  pagerNum: { innerHTML: '' },
  pagerPrev: { disabled: false },
  pagerNext: { disabled: false }
};

const tableCtx = {
  students: [
    { mssv: '123000001', name: 'Nguyễn Văn A', is_active: true },
    { mssv: '123000002', name: 'Trần Thị B', is_active: true },
    { mssv: '123000003', name: 'Lê Văn C', is_active: true },
    { mssv: '123000004', name: 'Phạm Thị D', is_active: true },
    { mssv: '123000005', name: 'Hoàng Văn E', is_active: true },
    { mssv: '123000006', name: 'Ngô Văn F', is_active: false }
  ],
  attendanceMap: {
    '123000001': { status: 'có mặt', time: '07:55:00', checkedOutAt: null, totalFineVnd: 0 },
    '123000002': { status: 'đi muộn', time: '08:10:00', checkedOutAt: null, totalFineVnd: 10000 },
    '123000003': { status: 'có mặt', time: '07:50:00', checkedOutAt: '2026-12-10T04:05:00.000Z', totalFineVnd: 0 },
    '123000004': { status: 'vắng có phép', time: 'Đã duyệt', checkedOutAt: null, totalFineVnd: 0 },
    '123000006': { status: 'có mặt', time: '07:52:00', checkedOutAt: null, totalFineVnd: 0 }
  },
  currentFilter: 'all',
  currentSearch: '',
  currentPage: 1,
  pageSize: 20,
  window: { _pendingResetRequestsByMssv: {}, _todayStudentScheduleMap: {} },
  document: {
    querySelector(sel) {
      const m = sel.match(/\.filter\[data-status="([^"]+)"\] \.count/);
      if (m) return countsMap[m[1]] || null;
      return null;
    },
    getElementById(id) {
      return domNodes[id] || null;
    }
  },
  escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  escapeJsAttr(v) {
    return String(v ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  },
  fmtClock() { return '11:05:00'; },
  formatVnd(n) { return `${Number(n || 0)}đ`; },
  Date,
  Math,
  Number,
  String
};

vm.runInNewContext(statsAndTableBlock, tableCtx);

// Verify updateStats counts
tableCtx.updateStats();
assert.equal(countsMap.all.textContent, 5, 'Total active students = 5');
assert.equal(countsMap.present.textContent, 2, 'Present = 2 (SV1, SV3)');
assert.equal(countsMap.late.textContent, 1, 'Late = 1 (SV2)');
assert.equal(countsMap.excused.textContent, 1, 'Excused = 1 (SV4)');
assert.equal(countsMap.absent.textContent, 1, 'Absent/unmarked = 1 (SV5)');
assert.equal(countsMap.not_checked_out.textContent, 2, 'Not checked out = 2 (SV1 + SV2 only)');

// Verify not_checked_out filter renders ONLY SV1 and SV2 with ✓ CO button
tableCtx.currentFilter = 'not_checked_out';
tableCtx.renderTable();
const filteredHtml = domNodes.studentTbody.innerHTML;
assert.match(filteredHtml, /123000001/, 'SV1 must appear in not_checked_out filter');
assert.match(filteredHtml, /123000002/, 'SV2 must appear in not_checked_out filter');
assert.doesNotMatch(filteredHtml, /123000003/, 'Already checked-out SV3 must NOT appear in not_checked_out filter');
assert.doesNotMatch(filteredHtml, /123000004/, 'Excused SV4 must NOT appear in not_checked_out filter');
assert.doesNotMatch(filteredHtml, /123000005/, 'Unmarked SV5 must NOT appear in not_checked_out filter');
assert.doesNotMatch(filteredHtml, /123000006/, 'Inactive SV6 must NOT appear');
assert.match(filteredHtml, /adminManualCheckout\('123000001'/, 'SV1 must have 1-tap adminManualCheckout button');
assert.match(filteredHtml, /adminManualCheckout\('123000002'/, 'SV2 must have 1-tap adminManualCheckout button');
assert.equal((filteredHtml.match(/✓ CO/g) || []).length, 2, 'Exactly 2 ✓ CO buttons rendered in not_checked_out filter');

// Verify all filter renders ✓ CO ONLY for the 2 not-checked-out students
tableCtx.currentFilter = 'all';
tableCtx.renderTable();
const allHtml = domNodes.studentTbody.innerHTML;
assert.equal((allHtml.match(/✓ CO/g) || []).length, 2, 'In all filter, only SV1 & SV2 should have ✓ CO button');
assert.doesNotMatch(allHtml, /adminManualCheckout\('123000003'/, 'Checked-out SV3 must not have ✓ CO button');
assert.doesNotMatch(allHtml, /adminManualCheckout\('123000004'/, 'Excused SV4 must not have ✓ CO button');
assert.doesNotMatch(allHtml, /adminManualCheckout\('123000005'/, 'Unmarked SV5 must not have ✓ CO button');

console.log('PASS: admin scheduled sessions, time validation, not_checked_out filter/stats, ✓ CO button, DOM IDs, and JS syntax verified.');
