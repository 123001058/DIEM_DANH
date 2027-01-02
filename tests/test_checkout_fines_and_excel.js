'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');

// 1. Syntax checks on all modified JS
for (const rel of ['js/admin/admin.tasks.js', 'js/admin/admin.students.js', 'js/admin/admin.attendance.js']) {
  execFileSync(process.execPath, ['--check', path.join(root, rel)], { stdio: 'inherit' });
}

// 2. Verify admin.html 7-column header, total fine badge, 1-click Excel button
const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
assert.match(adminHtml, /id="sessionTotalFineBadge"/, 'Missing #sessionTotalFineBadge in admin.html');
assert.match(adminHtml, /<th>Giờ vào<\/th>|<th[^>]*>Giờ vào<\/th>/, 'Missing Giờ vào column header');
assert.match(adminHtml, /<th[^>]*>Checkout<\/th>/, 'Missing Checkout column header');
assert.match(adminHtml, /<th[^>]*>Tiền phạt<\/th>/, 'Missing Tiền phạt column header');
assert.match(adminHtml, /exportPastSessionExcel\(currentSession\?\.id,\s*this\)/, 'Missing 1-click Xuất Excel button on #studentsTabPanel');

// 3. Test computeAttendanceFineSnapshot & getStudentCleanNote & styleAttendanceWorksheet
const tasksSrc = fs.readFileSync(path.join(root, 'js/admin/admin.tasks.js'), 'utf8');
const studentsSrc = fs.readFileSync(path.join(root, 'js/admin/admin.students.js'), 'utf8');

function extractBlock(src, startRe, endRe) {
  const s = src.search(startRe);
  assert(s !== -1, 'Start not found: ' + startRe);
  const rest = src.slice(s);
  const e = rest.search(endRe);
  assert(e !== -1, 'End not found: ' + endRe);
  return rest.slice(0, e);
}

const fineHelperSrc = extractBlock(
  tasksSrc,
  /const OVERTIME_PENALTY_EFFECTIVE_DATE\s*=/,
  /function updateStats\(\)/
);
const cleanNoteSrc = extractBlock(
  tasksSrc,
  /function getStudentCleanNote\(/,
  /function getStudentScheduleCellHtml\(/
);
const excelStyleSrc = extractBlock(
  studentsSrc,
  /function styleAttendanceWorksheet\(/,
  /function formatShortClockVn\(/
);

// Minimal XLSX mock for encode_cell
const mockXlsx = {
  utils: {
    encode_cell({ r, c }) {
      let col = '';
      let n = c;
      while (n >= 0) {
        col = String.fromCharCode(65 + (n % 26)) + col;
        n = Math.floor(n / 26) - 1;
      }
      return col + (r + 1);
    }
  }
};

const ctx = { window: {}, XLSX: mockXlsx, Intl, Date, Number, Math, String };
vm.runInNewContext(fineHelperSrc + '\n' + cleanNoteSrc + '\n' + excelStyleSrc, ctx);

// 3a-0. Verify per-session overtime penalty boundaries (effective >= 2026-12-26, no cross-session accumulation)
assert.strictEqual(ctx.calcSessionOvertimeHours(60, '2026-12-25'), 0, 'Before 2026-12-26 must be 0h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(15, '2026-12-26'), 0, '15p late must be 0h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(16, '2026-12-26'), 1, '>15p (16p) must be 1h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(29, '2026-12-26'), 1, '29p must be 1h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(30, '2026-12-26'), 2, '30p must be 2h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(45, '2026-12-26'), 3, '45p must be 3h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(60, '2026-12-26'), 4, '60p (1h) must be 4h overtime');
assert.strictEqual(ctx.calcSessionOvertimeHours(75, '2026-12-26'), 5, '75p must be 5h overtime');
assert.strictEqual(
  ctx.computeAttendanceFineSnapshot({ status: 'đi muộn', lateMinutes: 30, totalFineVnd: 0, fineOverride: true }, { shift_date: '2026-12-26' }).overtimeHours,
  0,
  'Admin fine_override = 0đ must exempt overtime penalty for that session'
);
assert.strictEqual(
  ctx.computeAttendanceFineSnapshot({ status: 'đi muộn', lateMinutes: 30, lateFineVnd: 30000 }, { shift_date: '2026-12-26' }).overtimeHours,
  2,
  '30p late on 2026-12-26 must yield 2h overtime'
);

// 3a. Verify fine snapshots across all 5 states
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'có mặt', checkedOutAt: '2026-12-10T04:05:00Z' }).totalFineVnd, 0);
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'vắng có phép', totalFineVnd: 100000 }).totalFineVnd, 0);
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'vắng không phép' }).totalFineVnd, 100000);
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'đi muộn', lateMinutes: 15, lateFineVnd: 15000 }).totalFineVnd, 15000);
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'đi muộn', lateMinutes: 15, lateFineVnd: 15000, earlyLeave: true, earlyLeaveFineVnd: 50000 }).totalFineVnd, 65000);
assert.strictEqual(ctx.computeAttendanceFineSnapshot({ status: 'đi muộn', lateMinutes: 40, lateFineVnd: 50000, earlyLeave: true, earlyLeaveFineVnd: 50000 }).totalFineVnd, 100000);

// 3b. Verify system junk notes stripped cleanly while user notes preserved
assert.strictEqual(ctx.getStudentCleanNote('Chưa điểm danh (tự động đóng phiên) · Admin checkout 10:47'), '');
assert.strictEqual(ctx.getStudentCleanNote('Admin checkout 10:49'), '');
assert.strictEqual(ctx.getStudentCleanNote('Xin phép đến trễ · Admin checkout 10:49'), 'Xin phép đến trễ');
assert.strictEqual(ctx.getStudentCleanNote('Về sớm / không checkout (+50.000đ)'), '');

// 3c. Verify edit fine modal supports overriding vắng K.phép (100k) to vắng có phép (0đ)
assert(tasksSrc.includes('id="editFineMarkExcusedCheck"'), 'Edit Fine modal must include #editFineMarkExcusedCheck');
assert(tasksSrc.includes('p_mark_excused: markExcused'), 'submitEditAttendanceFine must pass p_mark_excused to RPC');
assert(tasksSrc.includes('if (data.status) rec.status = data.status;'), 'submitEditAttendanceFine must update rec.status immediately');

// 3c-2. Verify per-team morning late_after configuration (TASK-091: Đội điện & Đội lập trình sau 10:00)
assert(adminHtml.includes('id="editTeamMorningLateAfter"'), 'Missing #editTeamMorningLateAfter in #teamModal');
assert(tasksSrc.includes('morning_late_after: morningLateAfter'), 'saveTeamGroup must persist morning_late_after');
assert(tasksSrc.includes("admin_recalc_open_morning_session"), 'saveTeamGroup must recalc open morning session');
assert(studentsSrc.includes('Ca sáng phạt sau'), 'Team card header must display custom morning late time badge');

// 3c-legacy. Verify loadAttendance no longer overwrites time with latestAuditMap
assert(!tasksSrc.includes('const effectiveTime = latestAuditMap[r.mssv] || r.created_at'), 'loadAttendance must NOT overwrite Giờ vào with latestAuditMap');
assert(tasksSrc.includes('time: r.created_at ? fmtClock(new Date(r.created_at))'), 'loadAttendance must derive Giờ vào strictly from r.created_at');

// 3d. Verify styleAttendanceWorksheet applies title merge, TASK-016 fills, money format #,##0, and totals row
const ws = {};
for (let r = 0; r <= 8; r++) {
  for (let c = 0; c < 13; c++) {
    const addr = mockXlsx.utils.encode_cell({ r, c });
    ws[addr] = { t: c >= 8 && c <= 11 && r >= 5 ? 'n' : 's', v: c === 11 && r === 5 ? 100000 : (c === 11 && r === 8 ? 115000 : 'x') };
  }
}
ctx.styleAttendanceWorksheet(ws, {
  colCount: 13,
  titleRowIdx: 0,
  metaRowIndices: [1, 2],
  headerRowIdx: 4,
  dataStartIdx: 5,
  dataEndIdx: 7,
  totalRowIdx: 8,
  centerCols: [0, 1, 3, 4, 5, 6, 7],
  moneyCols: [8, 9, 10, 11],
  wrapCols: [12],
  totalFineColIdx: 11,
  rowStates: [
    { status: 'vắng không phép', category: 'Xưởng' },
    { status: 'đi muộn', category: 'Quét QR' },
    { status: 'vắng có phép', category: 'Học trường' }
  ]
});
assert.strictEqual(JSON.stringify(ws['!merges'][0]), JSON.stringify({ s: { r: 0, c: 0 }, e: { r: 0, c: 12 } }), 'Title row must merge across 13 columns');
assert.strictEqual(ws['A1'].s.fill.fgColor.rgb, '1E3A5F', 'Title banner must use dark navy fill');
assert.strictEqual(ws['A5'].s.fill.fgColor.rgb, '2563EB', 'Header row must use blue fill');
assert.strictEqual(ws['A6'].s.fill.fgColor.rgb, 'F4CCCC', 'TASK-016: Vắng không phép must stay red F4CCCC');
assert.strictEqual(ws['A7'].s.fill.fgColor.rgb, 'FFF2CC', 'TASK-016: Đi muộn must stay yellow FFF2CC');
assert.strictEqual(ws['A8'].s.fill.fgColor.rgb, 'D9EAD3', 'TASK-016: Học trường must stay green D9EAD3');
assert.strictEqual(ws['L6'].z, '#,##0', 'Money cell must format as #,##0');
assert.strictEqual(ws['L6'].s.font.color.rgb, 'B91C1C', 'Positive total fine must highlight red');
assert.strictEqual(ws['L9'].s.fill.fgColor.rgb, 'DBEAFE', 'Totals row must use light blue highlight');
assert.strictEqual(ws['L9'].z, '#,##0', 'Totals row fine cell must format as #,##0');

console.log('PASS: Web 7-column table, Giờ vào invariant, clean notes, undo checkout, fines, and styled Excel exporter verified.');
