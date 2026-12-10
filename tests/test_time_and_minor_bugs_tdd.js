/**
 * TDD Frontend Test Suite for TASK-076: Time/Timezone, Clock Sync & Minor Bugs
 *   [TM-1] js/config.js exposes getVnDateKey(), syncServerClock(), getServerNowMs()
 *          and all 7 HTML pages reference js/config.js?v=12
 *   [TM-2] checkin.html & admin.students.js use getServerNowMs() for countdown/late clock
 *   [TM-3] executeStatusChange preserves prevRec.createdAt & prevRec.note
 *   [TM-4] Timezone hygiene: no raw .toLocaleDateString('sv-SE') without Asia/Ho_Chi_Minh,
 *          no UTC slice(0,10) for Excel filenames / leaveRowDate, +07:00 on leave bounds
 *   [TM-5] loadAttendanceReport chunks attendance query (<= 25 sessions/chunk)
 *   [TM-6] exportAttendanceByGroups sanitizes sheet names, avoids collisions & dedupes mssv
 *   [TM-7] js/lichhoc.js formatICalDate outputs RFC 5545 UTC without +0000 or ZZ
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

console.log('=== TASK-076 Time/Timezone & Minor Bugs Frontend TDD Suite ===');

test('[TM-1] js/config.js exposes getVnDateKey, syncServerClock, getServerNowMs & 7 HTML pages use ?v=12', () => {
  const cfg = read('js/config.js');
  assert(cfg.includes('function getVnDateKey('), 'js/config.js missing getVnDateKey()');
  assert(cfg.includes('async function syncServerClock('), 'js/config.js missing syncServerClock()');
  assert(cfg.includes('function getServerNowMs('), 'js/config.js missing getServerNowMs()');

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
    assert(read(p).includes('js/config.js?v=13'), `${p} must reference js/config.js?v=13`);
  }
});

test('[TM-2] checkin.html & admin.students.js use getServerNowMs() in tickCountdown()', () => {
  const checkin = read('checkin.html');
  const cIdx = checkin.indexOf('function tickCountdown()');
  assert(cIdx !== -1, 'checkin.html missing tickCountdown');
  assert(checkin.slice(cIdx, cIdx + 600).includes('getServerNowMs'), 'checkin.html tickCountdown must use getServerNowMs()');

  const adminStudents = read('js/admin/admin.students.js');
  const aIdx = adminStudents.indexOf('function tickCountdown()');
  assert(aIdx !== -1, 'admin.students.js missing tickCountdown');
  assert(adminStudents.slice(aIdx, aIdx + 600).includes('getServerNowMs'), 'admin.students.js tickCountdown must use getServerNowMs()');
});

test('[TM-3] executeStatusChange preserves prevRec.createdAt & prevRec.note', () => {
  const src = read('js/admin/admin.tasks.js');
  const start = src.indexOf('async function executeStatusChange()');
  assert(start !== -1, 'executeStatusChange not found');
  const fnSrc = src.slice(start, start + 3500);

  assert(
    /updatePayload\.created_at\s*=\s*prevRec\.createdAt/.test(fnSrc),
    'executeStatusChange must restore updatePayload.created_at = prevRec.createdAt when keeping existing check-in time'
  );
  assert(
    !/note:\s*reason\s*\|\|\s*['"]['"]/.test(fnSrc),
    'executeStatusChange must NOT blindly overwrite note with empty string when reason is empty'
  );
  assert(
    /prevRec\?\.note|prevRec\.note/.test(fnSrc),
    'executeStatusChange must preserve prevRec.note when reason is empty'
  );
});

test('[TM-4] Timezone hygiene: Asia/Ho_Chi_Minh on sv-SE, +07:00 on leave bounds, VN date on Excel filenames', () => {
  const tasks = read('js/admin/admin.tasks.js');
  assert(
    !/toLocaleDateString\('sv-SE'\)/.test(tasks),
    'admin.tasks.js must not call toLocaleDateString(\'sv-SE\') without timeZone: \'Asia/Ho_Chi_Minh\''
  );

  const leave = read('js/admin/admin.leave.js');
  assert(
    !/r\.sessions\?\.started_at\?\.slice\(0,\s*10\)/.test(leave),
    'admin.leave.js leaveRowDate must not slice UTC ISO string for VN date'
  );
  assert(
    !/toLocaleDateString\('sv-SE'\)/.test(leave),
    'admin.leave.js must not call toLocaleDateString(\'sv-SE\') without Asia/Ho_Chi_Minh'
  );

  const checkin = read('checkin.html');
  assert(
    !/new Date\(`\$\{date\}T00:00:00`\)/.test(checkin),
    'checkin.html leavePeriodBounds must use +07:00 offset'
  );

  const excelFiles = [
    'js/admin/admin.attendance.js',
    'js/admin/admin.students.js',
    'js/admin/admin.performance.js',
    'js/admin/admin.quiz.js',
  ];
  for (const f of excelFiles) {
    const content = read(f);
    assert(
      !/new Date\([^)]*\)\.toISOString\(\)\.slice\(0,\s*10\)/.test(content),
      `${f} must use getVnDateKey() instead of UTC toISOString().slice(0,10)`
    );
  }
});

test('[TM-5] loadAttendanceReport chunks attendance query by <= 25 sessions', () => {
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

test('[TM-6] exportAttendanceByGroups sanitizes sheet names, avoids collisions & dedupes mssv', () => {
  const src = read('js/admin/admin.attendance.js');
  const start = src.indexOf('function exportAttendanceByGroups(');
  assert(start !== -1, 'exportAttendanceByGroups not found');
  const fnSrc = src.slice(start, start + 9000);

  assert(
    /\[\\\/:\*\?\[\]\]|[:\\\/\?\*\[\]]/.test(fnSrc),
    'exportAttendanceByGroups must strip illegal Excel sheet characters'
  );
  assert(
    /usedSheetNames|sheetNames/.test(fnSrc),
    'exportAttendanceByGroups must deduplicate sheet names'
  );
  assert(
    /seenMssv|seenAllMssv/.test(fnSrc),
    'exportAttendanceByGroups must deduplicate mssv in "Tất cả SV" sheet'
  );
});

test('[TM-7] js/lichhoc.js formatICalDate outputs RFC 5545 UTC without +0000 or double ZZ', () => {
  const src = read('js/lichhoc.js');
  const match = src.match(/function formatICalDate\([^)]*\)\s*\{[\s\S]*?\n    \}/);
  assert(match, 'formatICalDate function not found in js/lichhoc.js');

  const sandbox = {};
  vm.runInNewContext(match[0], sandbox);
  const fn = sandbox.formatICalDate;

  assert.strictEqual(fn('2026-10-12T00:30:00+00:00'), '20261012T003000Z');
  assert.strictEqual(fn('2026-10-12T07:30:00+07:00'), '20261012T003000Z');
  assert.strictEqual(fn('2026-10-12T07:30:00'), '20261012T003000Z');
  assert(!/formatICalDate\([^)]+\)\s*\+\s*['"]Z['"]/.test(src), 'DTSTAMP must not append extra Z');
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
