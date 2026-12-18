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

check('Quiz bank has 105 V1.1 + FAQ V1.0 questions, >= 30 risk-based knockout questions, and ZERO field-dimension knockout questions', () => {
  assert(Array.isArray(bank), 'Bank must be an array');
  assert.strictEqual(bank.length, 105, `Expected 105 questions (80 V1.1 + 25 FAQ V1.0), got ${bank.length}`);
  const koList = bank.filter(q => q.is_knockout === true);
  assert(koList.length >= 30 && koList.length <= 40, `Expected 30..40 risk-based knockout questions, got ${koList.length}`);
  const fieldDimKo = koList.filter(q => q.category === 'Sân & Cấu kiện').map(q => q.code);
  assert.strictEqual(fieldDimKo.length, 0, `Field/object dimension questions ("Sân & Cấu kiện") must NEVER be knockout, found: ${fieldDimKo.join(', ')}`);
  for (const q of bank) {
    const joined = [q.question_text, ...q.options, q.explanation].join(' | ');
    assert(!/trên không\s+(được|cấm|bị|phải)/i.test(joined), `${q.code} contains ambiguous Vietnamese phrasing "trên không + verb"`);
    assert(!/\bTA\b/.test(q.question_text + ' ' + q.options.join(' ')), `${q.code} contains unexplained acronym "TA"`);
  }
  const teamQ = bank.find(q => q.code === 'RB27-Q61');
  assert(teamQ && teamQ.is_knockout === true && /3 sinh viên chính thức/i.test(teamQ.question_text + ' ' + teamQ.options.join(' ')), 'Missing RB27-Q61 on-field member count question');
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

check('Seed SQL, 80q & FAQ V1.0 migrations contain all 105 question codes from JSON bank', () => {
  const mig80 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261214173000_robocon_quiz_v11_80q_and_knockout.sql'), 'utf8');
  const migFaq = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261216195000_faq_v10_quiz_and_essay_sync.sql'), 'utf8');
  for (const q of bank) {
    assert(seedSql.includes(`'${q.code}'`) || mig80.includes(`'${q.code}'`) || migFaq.includes(`'${q.code}'`), `SQL migrations missing ${q.code}`);
  }
});

// 3. JS Syntax & HTML DOM / Routing
check('JS files pass node --check', () => {
  for (const rel of ['js/student.quiz.js', 'js/admin/admin.quiz.js', 'js/admin/robocon.essay.js', 'js/admin/admin.core.js']) {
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
  assert(/src="js\/student\.quiz\.js\?v=\d+"/.test(checkinHtml), 'Missing student.quiz.js?v=... script tag');
  assert(!checkinHtml.includes('robocon.essay.js'), 'Student checkin.html must NOT load admin-only robocon.essay.js');
  assert(checkinHtml.includes('initStudentQuizView'), 'Missing initStudentQuizView hook in switchStudentView');
  assert(!/2 đợt cố định|Thứ 2\s*[–-]\s*4|Thứ 5\s*[–-]\s*CN/i.test(checkinHtml), 'checkin.html must not contain legacy weekly fixed round copy');
});

check('admin.html and admin.core.js integrate quiz view, 4 tabs, category filter, Excel export, diagram presets, delete buttons, self-quiz and ?v=4 scripts', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminCore = fs.readFileSync(path.join(root, 'js/admin/admin.core.js'), 'utf8');
  const studentQuizJs = fs.readFileSync(path.join(root, 'js/student.quiz.js'), 'utf8');
  const adminQuizJs = fs.readFileSync(path.join(root, 'js/admin/admin.quiz.js'), 'utf8');
  assert(adminHtml.includes('id="nav-quiz"'), 'Missing #nav-quiz in admin.html');
  assert(adminHtml.includes('id="view-quiz"'), 'Missing #view-quiz in admin.html');
  assert(adminHtml.includes('id="quizTabResultsBtn"'), 'Missing results tab btn');
  assert(adminHtml.includes('id="quizTabHistoryBtn"'), 'Missing history tab btn');
  assert(adminHtml.includes('id="quizTabTakeBtn"'), 'Missing self-take tab btn');
  assert(adminHtml.includes('id="quizTabBankBtn"'), 'Missing bank tab btn');
  assert(adminHtml.includes('id="btnDeleteQuizRound"'), 'Missing delete round button in admin.html');
  assert(adminHtml.includes('id="btnExportQuizExcel"'), 'Missing #btnExportQuizExcel in admin.html');
  assert(adminHtml.includes('id="quizNewRoundCategory"'), 'Missing #quizNewRoundCategory in admin.html');
  assert(adminHtml.includes('id="quizQImageInput"'), 'Missing #quizQImageInput in admin.html');
  assert(adminHtml.includes('id="quizHistoryPanel"'), 'Missing #quizHistoryPanel in admin.html');
  assert(adminHtml.includes('id="quizTakePanel"'), 'Missing #quizTakePanel in admin.html');
  assert(adminHtml.includes('id="adminSelfQuizRoot"'), 'Missing #adminSelfQuizRoot in admin.html');
  assert(adminHtml.includes('id="quizOpenRoundModal"'), 'Missing #quizOpenRoundModal in admin.html');
  assert(adminHtml.includes('id="quizQuestionModal"'), 'Missing #quizQuestionModal in admin.html');
  assert(adminHtml.includes('id="quizImportModal"'), 'Missing #quizImportModal in admin.html');
  assert(adminHtml.includes('id="quizReviewModal"'), 'Missing #quizReviewModal in admin.html');
  assert(/src="js\/admin\/admin\.core\.js\?v=\d+"/.test(adminHtml), 'Missing bumped admin.core.js');
  assert(/src="js\/student\.quiz\.js\?v=\d+"/.test(adminHtml), 'Missing shared student.quiz.js in admin.html');
  assert(/src="js\/admin\/admin\.quiz\.js\?v=\d+"/.test(adminHtml), 'Missing admin.quiz.js script tag');
  assert(adminQuizJs.includes('exportAdminQuizRoundExcel'), 'Missing exportAdminQuizRoundExcel in admin.quiz.js');
  assert(studentQuizJs.includes('openQuizImageLightbox'), 'Missing openQuizImageLightbox in student.quiz.js');
  assert(!/2 đợt cố định|Thứ 2\s*[–-]\s*4|Thứ 5\s*[–-]\s*CN/i.test(adminHtml + '\n' + adminQuizJs + '\n' + studentQuizJs), 'Legacy fixed weekly schedule copy must be removed');
  assert(adminCore.includes("quiz: 'Kiểm tra luật Robocon 2027'"), 'Missing quiz in viewTitlesMap');
  assert(adminCore.includes("initAdminQuizView"), 'Missing initAdminQuizView in navTo');
  assert(studentQuizJs.includes('options.rootId'), 'student.quiz.js must support configurable rootId for Admin self-quiz');
});

check('Follow-up migration 20261207140000 drops students FK and defines delete/history RPCs', () => {
  const mig2 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261207140000_robocon_quiz_admin_play_history_delete.sql'), 'utf8');
  assert(mig2.includes('DROP CONSTRAINT IF EXISTS robocon_quiz_attempts_mssv_fkey'), 'Missing FK drop for non-student admins');
  assert(mig2.includes('FUNCTION public.admin_delete_quiz_round('), 'Missing admin_delete_quiz_round');
  assert(mig2.includes('FUNCTION public.admin_delete_quiz_attempt('), 'Missing admin_delete_quiz_attempt');
  assert(mig2.includes('FUNCTION public.admin_get_quiz_history('), 'Missing admin_get_quiz_history');
  assert(mig2.includes('public.is_admin()'), 'Missing is_admin guard in delete/history RPCs');
});

check('Manual rounds migration 20261207150000 removes auto-round calls and supports category_filter', () => {
  const mig3 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261207150000_robocon_quiz_manual_rounds.sql'), 'utf8');
  assert(mig3.includes('ADD COLUMN IF NOT EXISTS category_filter text DEFAULT NULL'), 'Missing category_filter column');
  assert(mig3.includes('DROP FUNCTION IF EXISTS public.ensure_current_weekly_quiz_round();'), 'Missing DROP FUNCTION ensure_current_weekly_quiz_round');
  assert(mig3.includes('p_category_filter text DEFAULT NULL'), 'Missing p_category_filter in admin_open_quiz_round');
  assert(mig3.includes('(v_round.category_filter IS NULL OR category = v_round.category_filter)'), 'Missing category_filter filter in start_robocon_quiz_attempt');

  for (const fn of ['get_student_quiz_overview', 'admin_get_quiz_dashboard', 'admin_get_quiz_history']) {
    const fnRegex = new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fn}\\([\\s\\S]*?\\$\\$;`);
    const match = mig3.match(fnRegex);
    assert(match, `Missing ${fn} definition in 20261207150000`);
    assert(!match[0].includes('ensure_current_weekly_quiz_round'), `${fn} must NOT call ensure_current_weekly_quiz_round`);
  }
});

check('Field diagram images exist on disk for all image_url entries (>= 15 questions) and migration 20261207160000 preserves answer security', () => {
  const withImg = bank.filter(q => q.image_url);
  assert(withImg.length >= 15, `Expected >= 15 questions with image_url, got ${withImg.length}`);
  for (const q of withImg) {
    const absImg = path.join(root, q.image_url);
    assert(fs.existsSync(absImg), `Missing diagram file for ${q.code}: ${q.image_url}`);
  }
  const mig4 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261207160000_robocon_quiz_question_images.sql'), 'utf8');
  assert(mig4.includes('ADD COLUMN IF NOT EXISTS image_url text DEFAULT NULL'), 'Missing image_url column in 20261207160000');
  const clientFn = mig4.match(/CREATE OR REPLACE FUNCTION public\._robocon_quiz_build_client_questions[\s\S]*?\$\$;/);
  assert(clientFn && clientFn[0].includes("'image_url'"), '_robocon_quiz_build_client_questions must include image_url');
  assert(!clientFn[0].includes('correct_index') && !clientFn[0].includes('option_order'), '_robocon_quiz_build_client_questions must NOT expose correct_index or option_order');
});

check('Knockout & 80Q migration 20261214173000 secures client payload and updates admin/student UI', () => {
  const mig5 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261214173000_robocon_quiz_v11_80q_and_knockout.sql'), 'utf8');
  assert(mig5.includes('ADD COLUMN IF NOT EXISTS is_knockout boolean'), 'Missing is_knockout column');
  assert(mig5.includes('ADD COLUMN IF NOT EXISTS knockout_failed boolean'), 'Missing knockout_failed column');
  const clientFn = mig5.match(/CREATE OR REPLACE FUNCTION public\._robocon_quiz_build_client_questions[\s\S]*?\$\$;/);
  assert(clientFn && clientFn[0].includes("'is_knockout'"), '_robocon_quiz_build_client_questions must include is_knockout');
  assert(!clientFn[0].includes('correct_index') && !clientFn[0].includes('option_order') && !clientFn[0].includes('explanation'), 'Client payload must NOT leak answers');
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminQuizJs = fs.readFileSync(path.join(root, 'js/admin/admin.quiz.js'), 'utf8');
  const studentQuizJs = fs.readFileSync(path.join(root, 'js/student.quiz.js'), 'utf8');
  assert(adminHtml.includes('id="quizTabEssayBtn"') && adminHtml.includes('id="quizQKnockoutInput"'), 'Missing essay tab or knockout checkbox in admin.html');
  assert(adminHtml.includes('robocon.essay.js'), 'admin.html must load robocon.essay.js');
  assert(adminQuizJs.includes('mountRoboconEssayBank') && adminQuizJs.includes('p_is_knockout'), 'admin.quiz.js missing essay mount or p_is_knockout');
  assert(studentQuizJs.includes('quiz-knockout-flag') && studentQuizJs.includes('knockout_failed'), 'student.quiz.js missing knockout UI handling');
  const essayJs = fs.readFileSync(path.join(root, 'js/admin/robocon.essay.js'), 'utf8');
  assert(essayJs.includes("id: 'TL-25'"), 'Missing TL-25 in robocon.essay.js');
});

check('Audit cleanup & targeted individual rounds migration 20261214190000 and UI wiring', () => {
  const mig6 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261214190000_robocon_quiz_audit_fixes_and_targeted_rounds.sql'), 'utf8');
  assert(mig6.includes('ADD COLUMN IF NOT EXISTS target_mssvs text[] DEFAULT NULL'), 'Missing target_mssvs column');
  assert(mig6.includes('p_target_mssvs text[] DEFAULT NULL'), 'Missing p_target_mssvs parameter in admin_open_quiz_round');
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminQuizJs = fs.readFileSync(path.join(root, 'js/admin/admin.quiz.js'), 'utf8');
  const studentQuizJs = fs.readFileSync(path.join(root, 'js/student.quiz.js'), 'utf8');
  assert(adminHtml.includes('id="quizNewRoundTargetsWrap"') && adminHtml.includes('name="quizNewRoundScope"'), 'Missing targeted round UI controls in admin.html');
  assert(adminQuizJs.includes('p_target_mssvs') && adminQuizJs.includes('onQuizRoundScopeChanged'), 'admin.quiz.js missing targeted round handlers');
  assert(studentQuizJs.includes('target_mssvs') && studentQuizJs.includes('Giao riêng'), 'student.quiz.js missing targeted badge');
  const q53 = bank.find(q => q.code === 'RB27-Q53');
  const q22 = bank.find(q => q.code === 'RB27-Q22');
  assert(q53 && q53.options[3].includes('lái tay hoặc tự động') && !q53.options[3].includes('bán tự động'), 'RB27-Q53 must use "tự động" wording');
  assert(q22 && !q22.rule_reference.includes('6.6.1'), 'RB27-Q22 must not reference unrelated Sec. 6.6.1');
});

check('Essay Q&A CRUD migration 20261215100000, modal UI, and removal of Admin badge', () => {
  const mig7 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215100000_robocon_essay_questions_crud.sql'), 'utf8');
  assert(mig7.includes('CREATE TABLE IF NOT EXISTS public.robocon_essay_questions'), 'Missing robocon_essay_questions table');
  assert(mig7.includes('USING (public.is_admin())'), 'Missing is_admin RLS policy on robocon_essay_questions');
  for (const fn of ['admin_list_essay_questions', 'admin_upsert_essay_question', 'admin_delete_essay_question']) {
    assert(mig7.includes(`FUNCTION public.${fn}(`), `Missing essay CRUD RPC ${fn}`);
  }
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const essayJs = fs.readFileSync(path.join(root, 'js/admin/robocon.essay.js'), 'utf8');
  const adminQuizJs = fs.readFileSync(path.join(root, 'js/admin/admin.quiz.js'), 'utf8');
  assert(adminHtml.includes('id="quizEssayModal"') && adminHtml.includes('id="quizEditEssayId"'), 'Missing #quizEssayModal in admin.html');
  assert(essayJs.includes('saveAdminEssayQuestion') && essayJs.includes('deleteAdminEssayQuestion'), 'robocon.essay.js missing CRUD handlers');
  assert(essayJs.includes("id: 'TL-45'"), 'robocon.essay.js should contain 45 essay questions (TL-01..TL-45)');
  const mig45 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215101500_robocon_essay_45q.sql'), 'utf8');
  assert(mig45.includes("'TL-26'") && mig45.includes("'TL-45'"), '20261215101500 missing TL-26..TL-45');
  assert(!adminQuizJs.includes('adminTag'), 'admin.quiz.js must not render Admin badge next to member names');
});

check('Manual Admin attendance ticking removed cleanly while preserving FRZ-003 password reset', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminTasks = fs.readFileSync(path.join(root, 'js/admin/admin.tasks.js'), 'utf8');
  const adminStudents = fs.readFileSync(path.join(root, 'js/admin/admin.students.js'), 'utf8');
  assert(!adminHtml.includes('confirmMarkAllAbsent') && !adminHtml.includes('confirmMarkAllPresent'), 'Bulk Admin tick buttons must be removed from admin.html');
  assert(!/onchange="promptChangeStatus/i.test(adminTasks) && !/onchange="promptChangeStatus/i.test(adminStudents), 'Manual status select dropdowns must be removed');
  assert(adminTasks.includes('admin-reset-password'), 'FRZ-003 admin password reset flow must stay intact');
});

// 4. Frozen features guard
check('No unrelated frozen files (FRZ-001..FRZ-005) were modified', () => {
  const diffOut = execSync('git diff --name-only', { cwd: root, encoding: 'utf8' });
  const changed = diffOut.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const frozenFiles = [
    'esp32_kiosk/esp32_kiosk.ino',
    'esp32_kiosk/qr_display.h',
    'supabase/functions/admin-reset-password/index.ts',
    'esp32_cam_ai/board_config.h',
    'esp32_cam_ai/app_httpd.cpp',
    'js/admin/admin.face.js'
  ];
  for (const f of frozenFiles) {
    assert(!changed.includes(f), `Frozen file modified: ${f}`);
  }
});

console.log(`\nTotal passed: ${passed}`);
