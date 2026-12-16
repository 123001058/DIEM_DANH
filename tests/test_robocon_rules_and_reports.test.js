const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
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

// 1. JS Syntax checks
check('JS syntax valid for robocon.rules.js, student.quiz.js, admin.quiz.js', () => {
  for (const rel of ['js/robocon.rules.js', 'js/student.quiz.js', 'js/admin/admin.quiz.js']) {
    execSync(`node --check "${path.join(root, rel)}"`, { stdio: 'pipe' });
  }
});

// 2. Rules Bank JSON integrity
const rulesBank = JSON.parse(fs.readFileSync(path.join(root, 'data', 'robocon_2027_rules_bank.json'), 'utf8'));
check('Rules Bank JSON has >= 150 rules, unique IDs, zero broken related_ids/conflicts', () => {
  assert(Array.isArray(rulesBank.rules) && rulesBank.rules.length >= 150, `Expected >=150 rules, got ${rulesBank.rules?.length}`);
  const idSet = new Set();
  for (const r of rulesBank.rules) {
    assert(r.id && !idSet.has(r.id), `Duplicate/missing rule id: ${r.id}`);
    idSet.add(r.id);
    assert(r.title_vi && r.body_vi && r.body_en, `Incomplete rule ${r.id}`);
  }
  for (const r of rulesBank.rules) {
    for (const rel of (r.related_ids || [])) {
      assert(idSet.has(rel), `Broken related_id ${rel} in ${r.id}`);
    }
    for (const c of (r.conflicts || [])) {
      assert(idSet.has(c.target_id), `Broken conflict target_id ${c.target_id} in ${r.id}`);
    }
  }
});

// 3. Load actual search engine from js/robocon.rules.js in VM
const sandbox = { window: {}, document: {}, fetch: () => {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'robocon.rules.js'), 'utf8'), sandbox);
const engine = sandbox.window._roboconRulesSearchEngine;

check('Search engine: "earth" finds >= 35 related rules including conflicts/exceptions (5.1.4, 6.3, 6.6.2)', () => {
  const res = engine.searchRoboconRules(rulesBank.rules, 'earth', 'all');
  assert(res.totalMatched >= 35, `Expected >= 35 matches for "earth", got ${res.totalMatched}`);
  assert(res.conflictCount >= 10, `Expected >= 10 conflict rules for "earth", got ${res.conflictCount}`);
  const ids = res.items.map(x => x.rule.id);
  assert(ids.includes('2.10'), 'Missing Earth Block definition 2.10');
  assert(ids.includes('5.1.4'), 'Missing Failure rule 5.1.4');
  assert(ids.includes('6.3'), 'Missing conflicting Sky Block rule 6.3');
  assert(ids.includes('6.6.2'), 'Missing exception rule 6.6.2');
});

check('Search engine: Vietnamese accent-insensitive ("khối đất" === "khoi dat")', () => {
  const r1 = engine.searchRoboconRules(rulesBank.rules, 'khối đất', 'all');
  const r2 = engine.searchRoboconRules(rulesBank.rules, 'khoi dat', 'all');
  assert(r1.totalMatched >= 20, `Expected >= 20 matches for "khối đất", got ${r1.totalMatched}`);
  assert.strictEqual(r1.totalMatched, r2.totalMatched, 'Accent-insensitive search mismatch');
});

check('Search engine: section number "1.1" matches 1.1 & APP-1.1 and NEVER false-matches 11.1 or 11.11', () => {
  const res = engine.searchRoboconRules(rulesBank.rules, '1.1', 'all');
  assert.strictEqual(res.isSectionMode, true, 'Must enter section mode for "1.1"');
  const directIds = res.items.filter(x => x.matchType === 'exact_id' || x.matchType === 'sub_id').map(x => x.rule.id);
  assert(directIds.includes('1.1'), 'Missing 1.1');
  assert(directIds.includes('APP-1.1'), 'Missing APP-1.1');
  assert(!directIds.includes('11.1'), 'False-matched 11.1');
  assert(!directIds.includes('11.11'), 'False-matched 11.11');
  assert(!directIds.includes('1.10'), 'False-matched 1.10');
});

check('Search engine: filter "conflicts" only returns rules with conflicts/exceptions', () => {
  const res = engine.searchRoboconRules(rulesBank.rules, 'earth', 'conflicts');
  assert(res.items.length >= 10, 'Expected >= 10 conflict items for earth');
  for (const item of res.items) {
    assert((item.rule.conflicts || []).length > 0 || item.matchType === 'conflict_ref', `Non-conflict rule leaked: ${item.rule.id}`);
  }
});

// 4. Quiz Bank V1.1 + FAQ V1.0 audit assertions
const quizBank = JSON.parse(fs.readFileSync(path.join(root, 'data', 'robocon_2027_quiz_bank.json'), 'utf8'));
check('Quiz Bank V1.1 + FAQ V1.0 Quality Gate: 105 questions, knockout flags, ratio <= 1.50, balanced correct_index, explicit CAD diagrams, Q35 Mustika exception', () => {
  assert.strictEqual(quizBank.length, 105, `Expected 105 questions (80 V1.1 + 25 FAQ V1.0), got ${quizBank.length}`);
  assert(quizBank.filter(q => q.is_knockout === true).length >= 35, 'Expected >= 35 knockout questions');
  const cats = {};
  let diagramCount = 0;
  let streak = 1;
  let prevIdx = -1;
  const fig4Codes = [];

  for (const q of quizBank) {
    assert(!q.question_text.includes('9.4.3'), `${q.code} references deleted rule 9.4.3 in question_text`);
    assert(!q.rule_reference.includes('9.4.3'), `${q.code} references deleted rule 9.4.3 in rule_reference`);
    assert(!/móc\/ngàm gia cố/i.test(q.options.join(' ')), `${q.code} contains non-PDF claim about móc/ngàm`);
    assert(!/hơi khác nhẹ/i.test(q.options.join(' ')), `${q.code} contains purchasing-note trap "hơi khác nhẹ"`);
    assert(!/±\s*\d+%/.test(q.options.join(' ')), `${q.code} contains trivia tolerance ±% in options`);
    assert(Array.isArray(q.options) && q.options.length === 4, `${q.code} must have 4 options`);
    assert(Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3, `${q.code} invalid correct_index`);

    const cLen = q.options[q.correct_index].length;
    const avgWrong = q.options.filter((_, i) => i !== q.correct_index).reduce((a, s) => a + s.length, 0) / 3;
    const ratio = cLen / Math.max(1, avgWrong);
    assert(ratio <= 1.50, `${q.code} correct option too long vs distractors (ratio=${ratio.toFixed(2)} > 1.50)`);

    if (q.correct_index === prevIdx) {
      streak++;
      assert(streak < 4, `${q.code} has ${streak} consecutive identical correct_index=${q.correct_index}`);
    } else {
      streak = 1;
      prevIdx = q.correct_index;
    }

    cats[q.category] = (cats[q.category] || 0) + 1;
    if (q.image_url) {
      diagramCount++;
      if (q.image_url.includes('fig4_sky_block_layout.png')) fig4Codes.push(q.code);
    }
  }
  assert.strictEqual(Object.keys(cats).length, 6, `Expected 6 categories, got ${Object.keys(cats).length}`);
  assert(diagramCount >= 20, `Expected >= 20 diagrams, got ${diagramCount}`);
  assert.deepStrictEqual(fig4Codes, ['RB27-Q13', 'RB27-Q33'], `fig4_sky_block_layout.png should only attach to Q13 & Q33, got ${fig4Codes}`);
  const q35 = quizBank.find(q => q.code === 'RB27-Q35');
  assert(q35.explanation.includes('5.1.3') && q35.explanation.includes('6.2'), 'Q35 explanation must mention Mustika removal (5.1.3 & 6.2)');
});

check('Rules Bank: all 12 colliding rule pairs are linked bidirectionally', () => {
  const byId = Object.fromEntries(rulesBank.rules.map(r => [r.id, r]));
  const pairs = [
    ['5.1.4', '6.3'], ['3.5.8', '6.3'], ['5.1.4', '6.6.2'], ['6.4', '6.2'],
    ['5.3.2', '6.4'], ['4.2.4', '11.19'], ['11.11', '11.4'], ['12.2', '11.4'],
    ['3.5.7', '8.3.3'], ['3.5.6', '8.3.2'], ['8.6.1', '8.1'], ['3.4.5', '4.4.3'],
    ['1.1', 'APP-1.3']
  ];
  for (const [a, b] of pairs) {
    assert(byId[a].conflicts.some(c => c.target_id === b), `Missing conflict ${a} -> ${b}`);
    assert(byId[b].conflicts.some(c => c.target_id === a), `Missing reverse conflict ${b} -> ${a}`);
  }
});

// 5. HTML & JS integration checks
check('admin.html & checkin.html wire Rules Bank + Question Reports + cache-busters', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const checkinHtml = fs.readFileSync(path.join(root, 'checkin.html'), 'utf8');
  assert(adminHtml.includes('css/robocon.rules.css?v=2'), 'admin.html missing robocon.rules.css?v=2');
  assert(adminHtml.includes('js/robocon.rules.js?v=4'), 'admin.html missing robocon.rules.js?v=4');
  assert(adminHtml.includes('id="quizTabRulesBtn"'), 'admin.html missing quizTabRulesBtn');
  assert(adminHtml.includes('id="quizTabReportsBtn"'), 'admin.html missing quizTabReportsBtn');
  assert(adminHtml.includes('id="adminRulesBankRoot"'), 'admin.html missing adminRulesBankRoot');
  assert(adminHtml.includes('id="adminQuizReportsList"'), 'admin.html missing adminQuizReportsList');
  assert(checkinHtml.includes('css/robocon.rules.css?v=2'), 'checkin.html missing robocon.rules.css?v=2');
  assert(checkinHtml.includes('js/robocon.rules.js?v=4'), 'checkin.html missing robocon.rules.js?v=4');
  assert(checkinHtml.includes('js/student.quiz.js?v=10'), 'checkin.html missing student.quiz.js?v=10');
  assert(adminHtml.includes('js/student.quiz.js?v=10'), 'admin.html missing student.quiz.js?v=10');
  assert(adminHtml.includes('js/admin/robocon.essay.js?v=4'), 'admin.html missing robocon.essay.js?v=4');
  assert(adminHtml.includes('js/admin/admin.quiz.js?v=10'), 'admin.html missing admin.quiz.js?v=10');
  const studentQuizJs = fs.readFileSync(path.join(root, 'js', 'student.quiz.js'), 'utf8');
  assert(!studentQuizJs.includes('renderQuizImageBlock(q.image_url, false)'), 'Active quiz attempt must NOT render CAD diagrams (prevents leaking dimensions/rules)');
  assert(studentQuizJs.includes('renderQuizImageBlock(item.image_url, true)'), 'Post-submit quiz review must still render CAD diagrams');
  assert(studentQuizJs.includes('renderRoboconRuleChips'), 'Post-submit quiz review must render clickable English PDF rule chips');
  const validRuleIds = new Set(rulesBank.rules.map(r => String(r.id).toUpperCase()));
  for (const q of quizBank) {
    const ids = engine.extractRuleIdsFromRef(q.rule_reference);
    assert(ids.length >= 1, `${q.code} rule_reference must contain clickable section ID`);
    for (const id of ids) {
      assert(validRuleIds.has(String(id).toUpperCase()), `${q.code} references unknown rule ID ${id} in robocon_2027_rules_bank.json`);
    }
    if (q.image_url) {
      assert(fs.existsSync(path.join(root, q.image_url)), `${q.code} missing image file ${q.image_url}`);
    }
  }
});

check('FAQ V1.0 integration: 53 FAQ rules, search & filter "faq", 5 CAD PNGs, 60 essay Q&A items', () => {
  const faqRules = rulesBank.rules.filter(r => r.source === 'FAQ V1.0');
  assert.strictEqual(faqRules.length, 53, `Expected 53 FAQ V1.0 entries, got ${faqRules.length}`);
  const faqFilter = engine.searchRoboconRules(rulesBank.rules, '', 'faq');
  assert(faqFilter.faqCount === 53, `Expected faqCount=53, got ${faqFilter.faqCount}`);
  const q3g = engine.searchRoboconRules(rulesBank.rules, 'FAQ-3g', 'all');
  assert(q3g.isSectionMode && q3g.items.some(x => x.rule.id === 'FAQ-3g'), 'Must find FAQ-3g in section mode');
  for (const img of [
    'images/robocon2027/faq_v1/faq1_transfer_handover.png',
    'images/robocon2027/faq_v1/faq2_level2_presence.png',
    'images/robocon2027/faq_v1/faq3_priority_airspace.png',
    'images/robocon2027/faq_v1/faq4_tower_protection.png',
    'images/robocon2027/faq_v1/faq5_retry_and_robot.png'
  ]) {
    assert(fs.existsSync(path.join(root, img)), `Missing FAQ CAD overlay PNG: ${img}`);
  }
  const essayBox = { window: {}, document: {} };
  vm.createContext(essayBox);
  vm.runInContext(fs.readFileSync(path.join(root, 'js', 'admin', 'robocon.essay.js'), 'utf8'), essayBox);
  assert.strictEqual(essayBox.window.ROBOCON_ESSAY_BANK.length, 60, `Expected 60 essay items (45 V1.1 + 15 FAQ V1.0), got ${essayBox.window.ROBOCON_ESSAY_BANK.length}`);
});

console.log(`\nSUMMARY: ${passed} checks passed.`);
