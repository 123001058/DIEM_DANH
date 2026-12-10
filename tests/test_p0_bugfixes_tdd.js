const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const faceHtml = read('face-sinhvien.html');
const adminHtml = read('admin.html');
const tasksJs = read('js/admin/admin.tasks.js');
const studentsJs = read('js/admin/admin.students.js');
const perfJs = read('js/admin/admin.performance.js');
const quizJs = read('js/student.quiz.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}\n  -> ${err.message}`);
  }
}

// 1. face-sinhvien.html loop() must NOT double-schedule setTimeout (2^N explosion)
test('face-sinhvien.html loop() schedules next frame only once (no 2^N recursion)', () => {
  const m = faceHtml.match(/async function loop\(\)\{[\s\S]*?\n\s{2}\}/);
  assert.ok(m, 'loop() must exist in face-sinhvien.html');
  const timeoutCalls = m[0].match(/setTimeout\s*\(\s*\(\)\s*=>\s*requestAnimationFrame\(loop\)/g) || [];
  assert.equal(timeoutCalls.length, 1, `Expected exactly 1 setTimeout(requestAnimationFrame(loop)) inside loop(), found ${timeoutCalls.length}`);
});

// 2. Stored XSS in Anonymous Feedback (admin.tasks.js)
test('admin.tasks.js escapes data-content, data-code, and x.type in feedback cards', () => {
  assert.doesNotMatch(
    tasksJs,
    /data-content="\$\{\(x\.content\|\|''\)\.toLowerCase\(\)\}"/,
    'Raw unescaped x.content in data-content attribute is a Stored XSS vulnerability'
  );
  assert.doesNotMatch(
    tasksJs,
    /data-code="\$\{\(x\.code\|\|''\)\.toLowerCase\(\)\}"/,
    'Raw unescaped x.code in data-code attribute must be escaped'
  );
  assert.match(
    tasksJs,
    /data-content="\$\{escapeHtml\(\(x\.content\|\|''\)\.toLowerCase\(\)\)\}"/,
    'data-content must wrap value with escapeHtml()'
  );
});

// 3. Duplicate listener on #reasonConfirmBtn (admin.html + admin.tasks.js)
test('executeStatusChange() is NOT bound twice (no duplicate onclick + addEventListener)', () => {
  const hasInlineOnclick = /id="reasonConfirmBtn"[^>]*onclick="executeStatusChange\(\)"/.test(adminHtml);
  const hasAddListener = /getElementById\('reasonConfirmBtn'\)\?\.addEventListener\('click',\s*executeStatusChange\)/.test(tasksJs);
  assert.ok(!(hasInlineOnclick && hasAddListener), 'reasonConfirmBtn must not have both inline onclick and addEventListener(click, executeStatusChange)');
});

// 4. viewPastSession() stops countdownTimer, fetches full session row, and tickCountdown guards is_open === false
test('viewPastSession() clears countdownTimer, fetches full session row, and tickCountdown guards closed session', () => {
  const vpMatch = studentsJs.match(/window\.viewPastSession\s*=\s*async function[\s\S]*?\n\};/);
  assert.ok(vpMatch, 'viewPastSession must exist');
  assert.match(vpMatch[0], /clearInterval\(countdownTimer\)/, 'viewPastSession must clearInterval(countdownTimer) before switching session');
  assert.match(vpMatch[0], /supabase\.from\('sessions'\)\.select\('\*'\)\.eq\('id',\s*sid\)\.maybeSingle\(\)/, 'viewPastSession must fetch complete session columns from Supabase');
  assert.doesNotMatch(vpMatch[0], /let sess = window\._todaySessionsMap/, 'viewPastSession must not rely on incomplete _todaySessionsMap cache');

  const tickMatch = studentsJs.match(/function tickCountdown\(\)\{[\s\S]*?\n\}/);
  assert.ok(tickMatch, 'tickCountdown must exist');
  assert.match(tickMatch[0], /currentSession\.is_open\s*===\s*false/, 'tickCountdown must return early when currentSession.is_open === false');
});

// 5. admin.performance.js avoids 1000-row PostgREST truncation & fetches shift_start_at / late_minutes
test('admin.performance.js uses safe chunkSize <= 25 and selects shift_start_at & late_minutes', () => {
  const chunkMatch = perfJs.match(/const chunkSize\s*=\s*(\d+)/);
  assert.ok(chunkMatch, 'chunkSize must be defined in admin.performance.js');
  assert.ok(Number(chunkMatch[1]) <= 25, `chunkSize must be <= 25 to avoid 1000-row PostgREST truncation, got ${chunkMatch[1]}`);
  assert.match(perfJs, /shift_start_at/, 'admin.performance.js must select shift_start_at from sessions');
  assert.match(perfJs, /late_minutes/, 'admin.performance.js must select late_minutes from attendance');
});

// 6. Zalo matrix checks both tinh_trang === 1 and tinh_trang === 2 (Báo nghỉ)
test('Zalo matrix in admin.tasks.js treats tinh_trang === 1 or 2 as cancelled (Báo nghỉ)', () => {
  assert.doesNotMatch(tasksJs, /is_cancelled:\s*tt\s*===\s*1\s*,/, 'Zalo matrix must not ignore tinh_trang === 2');
  assert.match(tasksJs, /is_cancelled:\s*tt\s*===\s*1\s*\|\|\s*tt\s*===\s*2/, 'Zalo matrix must treat both tinh_trang 1 and 2 as cancelled');
});

// 7. student.quiz.js does not cancel saveTimerId on question jump and restores quizSubmitBtn on error
test('student.quiz.js preserves autosave timer across question jumps and restores submit button on error', () => {
  const startTimerMatch = quizJs.match(/function startCountdownTimer\(\)\s*\{[\s\S]*?\n  \}/);
  assert.ok(startTimerMatch, 'startCountdownTimer must exist');
  const firstLines = startTimerMatch[0].split('\n').slice(0, 6).join('\n');
  assert.doesNotMatch(firstLines, /stopQuizTimers\(\)/, 'startCountdownTimer startup must only clear quizState.timerId, not saveTimerId');
  assert.match(firstLines, /clearInterval\(quizState\.timerId\)/, 'startCountdownTimer startup must clear only quizState.timerId');

  const submitMatch = quizJs.match(/async function submitActiveQuiz\([\s\S]*?\n  \}/);
  assert.ok(submitMatch, 'submitActiveQuiz must exist');
  assert.match(submitMatch[0], /btn\.disabled\s*=\s*false/, 'submitActiveQuiz must re-enable quizSubmitBtn on error');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
