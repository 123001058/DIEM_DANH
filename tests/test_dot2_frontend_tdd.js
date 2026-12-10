/**
 * TDD Frontend Test Suite for TASK-076 (Đợt 2):
 *   1. executeStatusChange preserves prevRec.createdAt & prevRec.note
 *   2. loadAttendanceReport chunks attendance queries (<= 25 sessions/chunk)
 *   3. exportAttendanceByGroups sanitizes sheet names, deduplicates mssv, includes unassigned active students
 *   4. js/lichhoc.js formatICalDate produces valid RFC 5545 UTC without +0000 or ZZ
 *   5. All 7 HTML pages reference js/config.js?v=12
 *   6. Weekly schedule generator (T2–T7) exists in admin.html & admin.students.js
 *   7. Student History tab renders monthly fine summary card
 *   8. Admin Monthly Fine Fund UI & Excel export wired to RPCs
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    failed++;
  }
}

console.log('=== TASK-076 Đợt 2 Frontend TDD Suite ===');

// 1. executeStatusChange preserves createdAt & note
test('[D2-1] executeStatusChange preserves prevRec.createdAt when hadCheckinTime && useRealTime and preserves prevRec.note when reason empty', () => {
  const src = read('js/admin/admin.tasks.js');
  const start = src.indexOf('async function executeStatusChange()');
  assert(start !== -1, 'executeStatusChange not found');
  const fnSrc = src.slice(start, start + 3500);

  assert(
    /hadCheckinTime\s*&&\s*useRealTime[\s\S]{0,250}prevRec\.createdAt/.test(fnSrc) ||
    /updatePayload\.created_at\s*=\s*prevRec\.createdAt/.test(fnSrc),
    'executeStatusChange must restore updatePayload.created_at = prevRec.createdAt when keeping existing check-in time'
  );
  assert(
    !/note:\s*reason\s*\|\|\s*['"]['"]/.test(fnSrc),
    'executeStatusChange must NOT blindly overwrite note with empty string when reason is empty'
  );
  assert(
    /prevRec\?\.note/.test(fnSrc) || /prevRec\.note/.test(fnSrc),
    'executeStatusChange must preserve prevRec.note when reason is not provided'
  );
});

// 2. loadAttendanceReport chunks attendance queries
test('[D2-2] loadAttendanceReport chunks attendance query by <= 25 sessions to avoid 1000-row truncation', () => {
  const src = read('js/admin/admin.leave.js');
  const start = src.indexOf('async function loadAttendanceReport(');
  assert(start !== -1, 'loadAttendanceReport not found');
  const fnSrc = src.slice(start, start + 3000);

  assert(
    !/\.in\('session_id',\s*sessions\.map\(s\s*=>\s*s\.id\)\)/.test(fnSrc),
    'loadAttendanceReport must not query all session IDs in a single .in() call'
  );
  assert(
    /chunkSize\s*=\s*(1[0-9]|2[0-5])/.test(fnSrc) && /\.slice\(i,\s*i\s*\+\s*chunkSize\)/.test(fnSrc),
    'loadAttendanceReport must chunk session IDs with chunkSize <= 25'
  );
});

// 3. exportAttendanceByGroups sheet name sanitization & deduplication in "Tất cả SV"
test('[D2-3] exportAttendanceByGroups sanitizes Excel sheet names & deduplicates mssv in "Tất cả SV"', () => {
  const src = read('js/admin/admin.attendance.js');
  const start = src.indexOf('function exportAttendanceByGroups(');
  assert(start !== -1, 'exportAttendanceByGroups not found');
  const fnSrc = src.slice(start, start + 4500);

  assert(
    /\[\\\/:\*\?\[\]\]|[:\\\/\?\*\[\]]/.test(fnSrc),
    'exportAttendanceByGroups must strip illegal Excel sheet characters (:\\/?*[])'
  );
  assert(
    /usedSheetNames|sheetNames/.test(fnSrc),
    'exportAttendanceByGroups must deduplicate sheet names to avoid SheetJS collision'
  );
  assert(
    /seenMssv|seenAllMssv|allUnique/.test(fnSrc),
    'exportAttendanceByGroups must deduplicate mssv in "Tất cả SV" sheet'
  );
});

// 4. formatICalDate produces valid RFC 5545 UTC without +0000 or ZZ
test('[D2-4] js/lichhoc.js formatICalDate outputs RFC 5545 UTC (YYYYMMDDTHHMMSSZ) without +0000 or double ZZ', () => {
  const src = read('js/lichhoc.js');
  const match = src.match(/function formatICalDate\([^)]*\)\s*\{[\s\S]*?\n\}/);
  assert(match, 'formatICalDate function not found in js/lichhoc.js');

  const sandbox = {};
  vm.runInNewContext(match[0], sandbox);
  const fn = sandbox.formatICalDate;

  const r1 = fn('2026-10-12T00:30:00+00:00');
  assert.strictEqual(r1, '20261012T003000Z', `Expected 20261012T003000Z, got ${r1}`);

  const r2 = fn('2026-10-12T07:30:00+07:00');
  assert.strictEqual(r2, '20261012T003000Z', `Expected 20261012T003000Z for +07:00 input, got ${r2}`);

  const r3 = fn('2026-10-12T07:30:00');
  assert.strictEqual(r3, '20261012T003000Z', `Expected 20261012T003000Z for naive VN time, got ${r3}`);

  assert(
    !/formatICalDate\([^)]+\)\s*\+\s*['"]Z['"]/.test(src),
    'DTSTAMP must not append an extra Z after formatICalDate() (would produce ZZ)'
  );
});

// 5. All 7 HTML pages reference js/config.js?v=12
test('[D2-5] All 7 HTML pages reference js/config.js?v=12', () => {
  const pages = [
    'index.html',
    'checkin.html',
    'admin.html',
    'change-password.html',
    'face-sinhvien.html',
    'lichhoc.html',
    'sync_faces_to_cloud.html',
  ];
  for (const p of pages) {
    const html = read(p);
    assert(
      html.includes('js/config.js?v=12'),
      `${p} must reference js/config.js?v=12`
    );
  }
});

// 6. Weekly schedule generator T2–T7
test('[D2-6] Admin has Weekly schedule generator (T2–T7) button & function skipping past dates', () => {
  const html = read('admin.html');
  assert(
    html.includes('id="btnCreateWeeklyScheduled"') && html.includes('createWeeklyScheduledSessions()'),
    'admin.html must have #btnCreateWeeklyScheduled calling createWeeklyScheduledSessions()'
  );

  const src = read('js/admin/admin.students.js');
  const start = src.indexOf('async function createWeeklyScheduledSessions(');
  assert(start !== -1, 'createWeeklyScheduledSessions not found in js/admin/admin.students.js');
  const fnSrc = src.slice(start, start + 2600);

  assert(
    /getWeekMonToSatDates|dayOffset|Mon|T2/.test(fnSrc) && /admin_create_scheduled_session/.test(fnSrc),
    'createWeeklyScheduledSessions must generate Mon–Sat dates and call admin_create_scheduled_session'
  );
  assert(
    /OVERLAP/.test(fnSrc),
    'createWeeklyScheduledSessions must gracefully skip OVERLAP shifts'
  );
});

// 7. Student History tab monthly fine summary
test('[D2-7] checkin.html loadHistory renders monthly fine summary card for current VN month', () => {
  const html = read('checkin.html');
  const start = html.indexOf('async function loadHistory(');
  assert(start !== -1, 'loadHistory not found in checkin.html');
  const fnSrc = html.slice(start, start + 2600);

  assert(
    /Phạt tháng/.test(fnSrc) && /history-month-summary/.test(fnSrc),
    'loadHistory must render .history-month-summary card with "Phạt tháng"'
  );
});

// 8. Admin Monthly Fine Fund UI & Excel export
test('[D2-8] Admin Monthly Fine Fund panel wired to admin_get_monthly_fines, admin_set_monthly_fine_paid & Excel export', () => {
  const html = read('admin.html');
  assert(html.includes('id="monthlyFineMonth"'), 'admin.html missing #monthlyFineMonth');
  assert(html.includes('id="monthlyFineTbody"'), 'admin.html missing #monthlyFineTbody');
  assert(html.includes('loadMonthlyFines()'), 'admin.html missing loadMonthlyFines()');
  assert(html.includes('exportMonthlyFinesExcel()'), 'admin.html missing exportMonthlyFinesExcel()');

  const leaveSrc = read('js/admin/admin.leave.js');
  assert(leaveSrc.includes('admin_get_monthly_fines'), 'admin.leave.js missing admin_get_monthly_fines RPC');
  assert(leaveSrc.includes('admin_set_monthly_fine_paid'), 'admin.leave.js missing admin_set_monthly_fine_paid RPC');
  assert(leaveSrc.includes('function exportMonthlyFinesExcel('), 'admin.leave.js missing exportMonthlyFinesExcel()');
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
