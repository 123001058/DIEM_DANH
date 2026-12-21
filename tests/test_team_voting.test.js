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
  assert(adminHtml.includes('js/admin/admin.voting.js?v=7'), 'Missing admin.voting.js?v=7');
  assert(adminCore.includes('initAdminVotingView'), 'Missing initAdminVotingView in admin.core.js');
  assert(mig3.includes('ADD COLUMN IF NOT EXISTS max_choices int NOT NULL DEFAULT 10'), 'Missing max_choices column');
  assert(mig3.includes('FUNCTION public.student_cast_team_votes('), 'Missing student_cast_team_votes RPC');
  assert(mig4.includes('IF v_cand_count < v_required THEN'), 'Missing exact choice count enforcement in SQL');
  assert(studentVotingJs.includes('candidateMssvs.length !== requiredChoices'), 'Missing exact choice count enforcement in UI');
});

check('Diligence ranking & UI ignore checkout and fines completely (TASK-081)', () => {
  const migDil = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261221114000_diligence_ignore_checkout_and_fines.sql'),
    'utf8'
  );
  const migDil2 = fs.readFileSync(
    path.join(root, 'supabase', 'migrations', '20261221115000_diligence_exclude_admin_and_set_dec14_21.sql'),
    'utf8'
  );
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminVotingJs = fs.readFileSync(path.join(root, 'js', 'admin', 'admin.voting.js'), 'utf8');

  assert(migDil.includes('FUNCTION public._calc_diligence_ranking('), 'Missing _calc_diligence_ranking in migration');
  assert(
    migDil2.includes("st.mssv <> '123001058'"),
    'Diligence ranking must exclude Nguyễn Khánh Hòa (123001058)'
  );
  assert(
    migDil2.includes("DATE '2026-12-14'") && migDil2.includes("DATE '2026-12-21'"),
    'Diligence ranking must default to 2026-12-14 -> 2026-12-21'
  );
  assert(
    migDil.includes('attended_count DESC') && migDil.includes('present_count DESC'),
    'Diligence ranking must sort by attended_count DESC, present_count DESC'
  );
  const sqlBody = migDil.replace(/--.*$/gm, '');
  assert(!sqlBody.includes('total_fine_vnd ASC'), 'Diligence ranking must NOT sort by total_fine_vnd');
  assert(!/checked_out_at|early_leave/.test(sqlBody), 'Diligence ranking SQL must NOT reference checkout fields');

  const panelStart = adminHtml.indexOf('id="votePanelDiligence"');
  const panelEnd = adminHtml.indexOf('</section>', panelStart);
  const dilHtml = adminHtml.slice(panelStart, panelEnd);
  assert(dilHtml.includes('Tổng buổi đi'), 'Diligence table must show Tổng buổi đi column');
  assert(!dilHtml.includes('Tổng phạt'), 'Diligence table must NOT show Tổng phạt column');
  assert(!dilHtml.includes('Tiền phạt quỹ'), 'Diligence title must NOT show Tiền phạt quỹ');

  assert(!adminVotingJs.includes('TỔNG QUỸ PHẠT'), 'admin.voting.js must NOT show TỔNG QUỸ PHẠT');
  assert(!adminVotingJs.includes('Tổng tiền phạt'), 'admin.voting.js must NOT show Tổng tiền phạt');
  assert(adminVotingJs.includes("'Tổng buổi đi'"), 'Excel export must include Tổng buổi đi');
  assert(adminVotingJs.includes("'Bang_Chuyen_Can'"), 'Excel export must use sheet Bang_Chuyen_Can');
});

console.log(`\nTotal voting checks passed: ${passed}`);
