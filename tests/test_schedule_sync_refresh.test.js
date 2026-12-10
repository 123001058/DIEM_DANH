const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('js/admin/admin.students.js', 'utf8');
const adminHtml = fs.readFileSync('admin.html', 'utf8');
assert.match(adminHtml, /js\/admin\/admin\.students\.js\?v=\d+/, 'admin loads the updated sync script cache version');
const helperMatch = source.match(/function refreshEmbeddedMeTimetable\(\)\s*\{[\s\S]*?\n\}/);
assert.ok(helperMatch, 'schedule sync refresh helper exists');

let reloadCount = 0;
let fallbackSrc = '';
const frame = {
  contentWindow: { location: { reload() { reloadCount += 1; } } },
  getAttribute(name) { return name === 'src' ? 'lichhoc.html?embed=1' : null; },
  set src(value) { fallbackSrc = value; }
};
const context = {
  document: { getElementById(id) { return id === 'meTimetableFrame' ? frame : null; } },
  Date
};
vm.runInNewContext(`${helperMatch[0]}; refreshEmbeddedMeTimetable();`, context);
assert.equal(reloadCount, 1, 'loaded timetable iframe reloads from Supabase');
assert.equal(fallbackSrc, '', 'same-origin iframe does not need URL fallback');

const singleSync = source.slice(source.indexOf('async function syncStudentScheduleSingle'), source.indexOf('async function syncSchedulesForConfiguredRange'));
const rangeSync = source.slice(source.indexOf('async function syncSchedulesForConfiguredRange'), source.indexOf('async function syncSchedulesFromME'));
const latestSync = source.slice(source.indexOf('async function syncSchedulesFromME'), source.indexOf('function startCountdown'));
for (const [name, body] of [['single-student', singleSync], ['date-range class', rangeSync], ['latest ME', latestSync]]) {
  assert.match(body, /refreshEmbeddedMeTimetable\(\)/, `${name} sync refreshes timetable after success`);
}
assert.match(latestSync, /if\s*\(!targetDate\)\s*return syncSchedulesForConfiguredRange\(btn, isAuto\)/,
  'manual and automatic full sync use the configured date range');
assert.ok(
  latestSync.indexOf('return syncSchedulesForConfiguredRange(btn, isAuto)') < latestSync.indexOf("rpc('admin_sync_student_schedules'"),
  'full sync is routed to the bounded range RPC before the legacy table-replacement RPC'
);

console.log('PASS: iframe refresh helper, three sync paths, and full-sync range routing verified.');
