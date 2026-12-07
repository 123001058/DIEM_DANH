const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
let passed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.message}`);
    process.exitCode = 1;
  }
}

// 1. Validate Quiz Bank JSON
const bankPath = path.join(root, 'data', 'robocon_2027_quiz_bank.json');
const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));

check('Quiz bank has >= 50 questions', () => {
  assert(Array.isArray(bank), 'Bank must be an array');
  assert(bank.length >= 50, `Expected >= 50 questions, got ${bank.length}`);
});

check('Every question has unique code, unique text, 4 distinct non-positional options, valid correct_index, rule_reference & explanation', () => {
  const codes = new Set();
  const texts = new Set();
  const forbiddenPositionalRe = /(cả\s+[a-d]\s+và\s+[a-d]|tất cả\s+(các\s+)?(đáp án|phương án|ý)\s+trên|không\s+có\s+(đáp án|phương án)\s+nào\s+trên|đáp án\s+[a-d]\s+và\s+[a-d])/i;

  for (const q of bank) {
    assert(q.code && !codes.has(q.code), `Duplicate or missing code: ${q.code}`);
    codes.add(q.code);

    const qt = String(q.question_text || '').trim();
    assert(qt.length >= 15 && !texts.has(qt), `Duplicate or short question_text for ${q.code}`);
    texts.add(qt);

    assert(Array.isArray(q.options) && q.options.length === 4, `${q.code} must have 4 options`);
    const optSet = new Set(q.options.map(o => String(o || '').trim()));
    assert(optSet.size === 4, `${q.code} has duplicate or empty options`);

    for (const opt of q.options) {
      assert(!forbiddenPositionalRe.test(opt), `${q.code} has positional-dependent option: "${opt}"`);
    }

    assert(Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3, `${q.code} invalid correct_index`);
    assert(String(q.rule_reference || '').trim().length > 0, `${q.code} missing rule_reference`);
    assert(String(q.explanation || '').trim().length > 10, `${q.code} missing explanation`);
  }
});

// 2. Validate SQL Migration & Seed
const schemaSql = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261207120000_robocon_rule_quiz.sql'), 'utf8');
const seedSql = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261207120100_seed_robocon_2027_quiz_bank.sql'), 'utf8');

check('SQL migration creates 3 quiz tables and enables RLS on all 3', () => {
  for (const tbl of ['robocon_quiz_questions', 'robocon_quiz_rounds', 'robocon_quiz_attempts']) {
    assert(schemaSql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`), `Missing table ${tbl}`);
    assert(schemaSql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`), `Missing RLS on ${tbl}`);
  }
  assert(schemaSql.includes('USING (public.is_admin())'), 'Missing admin-only guard on questions');
  assert(schemaSql.includes('REVOKE ALL ON TABLE public.robocon_quiz_questions FROM public, anon;'), 'Missing anon revoke on questions');
});

check('SQL migration defines weekly + manual + server-side random & grading RPCs', () => {
  const requiredFns = [
    'ensure_current_weekly_quiz_round',
    'get_student_quiz_overview',
    'start_robocon_quiz_attempt',
    'save_robocon_quiz_progress',
    'submit_robocon_quiz_attempt',
    'get_robocon_quiz_attempt_review',
    'admin_open_quiz_round',
    'admin_toggle_quiz_round',
    'admin_upsert_quiz_question',
    'admin_delete_quiz_question',
    'admin_import_quiz_questions',
    'admin_get_quiz_dashboard'
  ];
  for (const fn of requiredFns) {
    assert(schemaSql.includes(`FUNCTION public.${fn}(`), `Missing RPC ${fn}`);
  }
  assert(schemaSql.includes('ORDER BY random()'), 'Missing ORDER BY random() for questions/options');
  assert(schemaSql.includes("Asia/Ho_Chi_Minh"), 'Missing Asia/Ho_Chi_Minh timezone handling');
  assert(schemaSql.includes('_robocon_quiz_build_client_questions'), 'Missing client question sanitizer');
});

check('Client question sanitizer strips correct_index and option_order', () => {
  const match = schemaSql.match(/CREATE OR REPLACE FUNCTION public\._robocon_quiz_build_client_questions[\s\S]*?\$\$;/);
  assert(match, 'Could not find _robocon_quiz_build_client_questions');
  const body = match[0];
  assert(!body.includes('correct_index'), 'Client payload must NOT include correct_index');
  assert(!body.includes('option_order'), 'Client payload must NOT include option_order');
  assert(!body.includes('explanation'), 'Client payload must NOT include explanation before submit');
});

check('Seed SQL contains all question codes from JSON bank', () => {
  for (const q of bank) {
    assert(seedSql.includes(`'${q.code}'`), `Seed SQL missing ${q.code}`);
  }
});

// 3. JS Syntax & HTML DOM / Routing
check('JS files pass node --check', () => {
  for (const rel of ['js/student.quiz.js', 'js/admin/admin.quiz.js', 'js/admin/admin.core.js']) {
    execSync(`node --check "${path.join(root, rel)}"`, { stdio: 'pipe' });
  }
});

check('checkin.html inline scripts are syntactically valid and quiz view/nav integrated', () => {
  const checkinHtml = fs.readFileSync(path.join(root, 'checkin.html'), 'utf8');
  const scripts = checkinHtml.match(/<script>[\s\S]*?<\/script>/gi) || [];
  assert(scripts.length >= 1, 'Expected inline script in checkin.html');
  for (const s of scripts) {
    const code = s.replace(/^<script>/i, '').replace(/<\/script>$/i, '');
    new Function(code);
  }
  assert(checkinHtml.includes('id="snav-quiz"'), 'Missing #snav-quiz in checkin.html');
  assert(checkinHtml.includes('id="view-quiz"'), 'Missing #view-quiz in checkin.html');
  assert(checkinHtml.includes('id="studentQuizRoot"'), 'Missing #studentQuizRoot in checkin.html');
  assert(checkinHtml.includes('src="js/student.quiz.js?v=1"'), 'Missing student.quiz.js script tag');
  assert(checkinHtml.includes('initStudentQuizView'), 'Missing initStudentQuizView hook in switchStudentView');
});

check('admin.html and admin.core.js integrate quiz view, modals and script', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminCore = fs.readFileSync(path.join(root, 'js/admin/admin.core.js'), 'utf8');
  assert(adminHtml.includes('id="nav-quiz"'), 'Missing #nav-quiz in admin.html');
  assert(adminHtml.includes('id="view-quiz"'), 'Missing #view-quiz in admin.html');
  assert(adminHtml.includes('id="quizOpenRoundModal"'), 'Missing #quizOpenRoundModal in admin.html');
  assert(adminHtml.includes('id="quizQuestionModal"'), 'Missing #quizQuestionModal in admin.html');
  assert(adminHtml.includes('id="quizImportModal"'), 'Missing #quizImportModal in admin.html');
  assert(adminHtml.includes('id="quizReviewModal"'), 'Missing #quizReviewModal in admin.html');
  assert(adminHtml.includes('src="js/admin/admin.core.js?v=8"'), 'Missing bumped admin.core.js?v=8');
  assert(adminHtml.includes('src="js/admin/admin.quiz.js?v=1"'), 'Missing admin.quiz.js script tag');
  assert(adminCore.includes("quiz: 'Kiểm tra luật Robocon 2027'"), 'Missing quiz in viewTitlesMap');
  assert(adminCore.includes("initAdminQuizView"), 'Missing initAdminQuizView in navTo');
});

// 4. Frozen features guard
check('No frozen files (FRZ-001..FRZ-005) were modified', () => {
  const diffOut = execSync('git diff --name-only', { cwd: root, encoding: 'utf8' });
  const changed = diffOut.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const frozenFiles = [
    'esp32_kiosk/esp32_kiosk.ino',
    'esp32_kiosk/qr_display.h',
    'supabase/functions/admin-reset-password/index.ts',
    'js/admin/admin.tasks.js',
    'esp32_cam_ai/board_config.h',
    'esp32_cam_ai/app_httpd.cpp',
    'js/admin/admin.face.js'
  ];
  for (const f of frozenFiles) {
    assert(!changed.includes(f), `Frozen file modified: ${f}`);
  }
});

console.log(`\nTotal passed: ${passed}`);
