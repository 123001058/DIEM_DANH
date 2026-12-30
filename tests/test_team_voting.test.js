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

check('SQL migration creates team_vote_rounds & team_votes with secret-ballot RLS and all RPCs', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215184000_team_voting_and_diligence.sql'), 'utf8');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.team_vote_rounds'), 'Missing team_vote_rounds table');
  assert(sql.includes('CREATE TABLE IF NOT EXISTS public.team_votes'), 'Missing team_votes table');
  assert(sql.includes('UNIQUE (round_id, voter_mssv)'), 'Missing 1-vote-per-member unique constraint');
  assert(sql.includes('ALTER TABLE public.team_vote_rounds ENABLE ROW LEVEL SECURITY'), 'Missing RLS on team_vote_rounds');
  assert(sql.includes('ALTER TABLE public.team_votes ENABLE ROW LEVEL SECURITY'), 'Missing RLS on team_votes');
  assert(sql.includes('CREATE POLICY team_votes_secret_select'), 'Missing secret ballot RLS policy on team_votes');
  assert(sql.includes('allow_self_vote boolean NOT NULL DEFAULT true'), 'Missing allow_self_vote default true');
  for (const fn of [
    '_calc_diligence_ranking',
    'get_student_voting_overview',
    'student_cast_team_vote',
    'admin_create_vote_round',
    'admin_update_vote_round_state',
    'admin_delete_vote_round',
    'admin_get_voting_dashboard'
  ]) {
    assert(sql.includes(`FUNCTION public.${fn}(`), `Missing RPC ${fn}`);
  }
});

check('Voting JS files pass node --check', () => {
  for (const rel of ['js/student.voting.js', 'js/admin/admin.voting.js', 'js/admin/admin.core.js']) {
    execSync(`node --check "${path.join(root, rel)}"`, { stdio: 'pipe' });
  }
});

check('checkin.html integrates student voting view cleanly without loading admin.voting.js', () => {
  const checkinHtml = fs.readFileSync(path.join(root, 'checkin.html'), 'utf8');
  assert(checkinHtml.includes('id="snav-voting"'), 'Missing #snav-voting');
  assert(checkinHtml.includes('id="view-voting"'), 'Missing #view-voting');
  assert(checkinHtml.includes('id="studentVotingRoot"'), 'Missing #studentVotingRoot');
  assert(checkinHtml.includes('js/student.voting.js?v=6'), 'Missing student.voting.js?v=6');
  assert(!checkinHtml.includes('admin.voting.js'), 'checkin.html must NOT load admin.voting.js');
});

check('admin.html & admin.core.js integrate admin voting, multi-select 10 & anonymous voters', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminCore = fs.readFileSync(path.join(root, 'js/admin/admin.core.js'), 'utf8');
  const mig3 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215192500_voting_multi_select_10_and_anonymous_voters.sql'), 'utf8');
  const mig4 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215201000_voting_require_exact_choices.sql'), 'utf8');
  const studentVotingJs = fs.readFileSync(path.join(root, 'js', 'student.voting.js'), 'utf8');
  assert(adminHtml.includes('id="nav-voting"'), 'Missing #nav-voting');
  assert(adminHtml.includes('id="view-voting"'), 'Missing #view-voting');
  assert(adminHtml.includes('id="votingCreateModal"'), 'Missing #votingCreateModal');
  assert(adminHtml.includes('id="voteNewMaxChoices"'), 'Missing #voteNewMaxChoices');
  assert(!adminHtml.includes('<th>Người được bầu</th>'), 'Voters table must be anonymous (no Người được bầu column)');
  assert(adminHtml.includes('id="voteTabCastBtn"') && adminHtml.includes('id="adminSelfVoteRoot"'), 'Missing Admin self-vote tab');
  assert(adminHtml.includes('js/student.voting.js?v=6'), 'Missing student.voting.js?v=6 in admin.html');
  assert(adminHtml.includes('js/admin/admin.voting.js?v=11'), 'Missing admin.voting.js?v=11');
  assert(adminCore.includes('initAdminVotingView'), 'Missing initAdminVotingView in admin.core.js');
  assert(mig3.includes('ADD COLUMN IF NOT EXISTS max_choices int NOT NULL DEFAULT 10'), 'Missing max_choices column');
  assert(mig3.includes('FUNCTION public.student_cast_team_votes('), 'Missing student_cast_team_votes RPC');
  assert(mig4.includes('IF v_cand_count < v_required THEN'), 'Missing exact choice count enforcement in SQL');
  assert(studentVotingJs.includes('candidateMssvs.length !== requiredChoices'), 'Missing exact choice count enforcement in UI');
});

check('Weekly diligence ranking sorts by ranking_fine_vnd ASC (late fine + excused*10k + unexcused*100k) without adding 10k/100k to actual fine (TASK-082)', () => {
  const migDil = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261222164000_weekly_diligence_ranking_formula.sql'),
    'utf8'
  );
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminVotingJs = fs.readFileSync(path.join(root, 'js', 'admin', 'admin.voting.js'), 'utf8');

  assert(migDil.includes('FUNCTION public._calc_diligence_ranking('), 'Missing _calc_diligence_ranking in migration');
  assert(
    migDil.includes("st.mssv <> '123001058'"),
    'Diligence ranking must exclude Nguyễn Khánh Hòa (123001058)'
  );
  assert(
    migDil.includes('(b.excused_count::bigint * 10000)') &&
      migDil.includes('(b.unexcused_count::bigint * 100000)'),
    'Diligence ranking must add 10k per excused and 100k per unexcused into ranking_fine_vnd'
  );
  assert(
    migDil.includes('b.late_fine_vnd AS total_fine_vnd'),
    'Actual fine (total_fine_vnd) must only include late_fine_vnd (excluding 10k excused, 100k unexcused, and checkout)'
  );
  assert(
    migDil.includes('ranking_fine_vnd ASC'),
    'Diligence ranking must sort by ranking_fine_vnd ASC (lowest penalty = highest rank)'
  );

  const panelStart = adminHtml.indexOf('id="votePanelDiligence"');
  const panelEnd = adminHtml.indexOf('</section>', panelStart);
  const dilHtml = adminHtml.slice(panelStart, panelEnd);
  assert(dilHtml.includes('Tiền phạt (Trễ)'), 'Diligence table must show Tiền phạt (Trễ) column');
  assert(dilHtml.includes('Mức phạt XH'), 'Diligence table must show Mức phạt XH column');

  assert(adminVotingJs.includes('excused * 10000 + unexcused * 100000'), 'Frontend fallback formula must match 10k/100k rule');
  assert(adminVotingJs.includes("'Tăng ca bù (giờ)'"), 'Excel export must include Tăng ca bù (giờ)');
  assert(adminVotingJs.includes("'Tiền phạt đi trễ (VNĐ)'"), 'Excel export must include Tiền phạt đi trễ (VNĐ)');
  assert(adminVotingJs.includes("'Mức phạt xếp hạng (VNĐ)'"), 'Excel export must include Mức phạt xếp hạng (VNĐ)');
});

check('Per-session overtime penalty migration enforces >= 2026-12-26 and >15p=1h, 30p=2h, 60p=4h without cross-session accumulation (TASK-084)', () => {
  const migOt = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261225091500_overtime_penalty_per_session_from_dec26.sql'),
    'utf8'
  );
  assert(migOt.includes('FUNCTION public.calculate_overtime_hours('), 'Missing calculate_overtime_hours SQL function');
  assert(migOt.includes("DATE '2026-12-26'"), 'Must enforce effective date 2026-12-26');
  assert(migOt.includes('coalesce(p_late_minutes, 0) <= 15 THEN 0'), 'Must keep <=15p at 0h');
  assert(migOt.includes('(coalesce(p_late_minutes, 0) / 15)::integer'), 'Must compute floor(late_minutes / 15)');
  assert(migOt.includes("'overtime_hours', r.overtime_hours"), 'Must return overtime_hours in _calc_diligence_ranking');
});

check('Clicking a diligence row opens itemized penalty details modal backed by admin_get_student_diligence_details (TASK-087)', () => {
  const migDet = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261230144000_diligence_student_penalty_details.sql'),
    'utf8'
  );
  const adminVotingJs = fs.readFileSync(path.join(root, 'js', 'admin', 'admin.voting.js'), 'utf8');
  assert(migDet.includes('FUNCTION public.admin_get_student_diligence_details('), 'Missing admin_get_student_diligence_details RPC');
  assert(adminVotingJs.includes('openDiligenceDetailModal('), 'Missing clickable openDiligenceDetailModal row handler');
  assert(adminVotingJs.includes("'admin_get_student_diligence_details'"), 'Missing RPC call to admin_get_student_diligence_details');
  assert(adminVotingJs.includes('openDiligenceItemEdit('), 'Missing inline edit button inside diligence details modal');
  assert(adminVotingJs.includes('submitDiligenceItemEdit'), 'Missing inline submitDiligenceItemEdit handler');
});

check('Student portal provides BXH Chuyên cần & itemized penalty details without leaking voting results (TASK-088)', () => {
  const migSt = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261230145500_student_diligence_ranking_and_details.sql'),
    'utf8'
  );
  const checkinHtml = fs.readFileSync(path.join(root, 'checkin.html'), 'utf8');
  const stDilJs = fs.readFileSync(path.join(root, 'js', 'student.diligence.js'), 'utf8');
  assert(migSt.includes('FUNCTION public.student_get_diligence_ranking('), 'Missing student_get_diligence_ranking RPC');
  assert(migSt.includes('FUNCTION public.student_get_diligence_details('), 'Missing student_get_diligence_details RPC');
  assert(checkinHtml.includes('id="snav-diligence"'), 'Missing #snav-diligence in checkin.html');
  assert(checkinHtml.includes('id="view-diligence"'), 'Missing #view-diligence in checkin.html');
  assert(checkinHtml.includes('js/student.diligence.js?v=1'), 'Missing student.diligence.js?v=1 in checkin.html');
  assert(stDilJs.includes('openStudentDiligenceDetail('), 'Missing openStudentDiligenceDetail in student.diligence.js');
});

console.log(`\nTotal voting checks passed: ${passed}`);
