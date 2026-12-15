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
  assert(checkinHtml.includes('js/student.voting.js?v=3'), 'Missing student.voting.js?v=3');
  assert(!checkinHtml.includes('admin.voting.js'), 'checkin.html must NOT load admin.voting.js');
});

check('admin.html & admin.core.js integrate admin voting, self-vote tab & candidate picker', () => {
  const adminHtml = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  const adminCore = fs.readFileSync(path.join(root, 'js/admin/admin.core.js'), 'utf8');
  const mig2 = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261215185500_voting_candidate_list_pure_votes.sql'), 'utf8');
  assert(adminHtml.includes('id="nav-voting"'), 'Missing #nav-voting');
  assert(adminHtml.includes('id="view-voting"'), 'Missing #view-voting');
  assert(adminHtml.includes('id="votingCreateModal"'), 'Missing #votingCreateModal');
  assert(adminHtml.includes('id="voteCandPickerWrap"'), 'Missing #voteCandPickerWrap');
  assert(adminHtml.includes('id="voteTabCastBtn"') && adminHtml.includes('id="adminSelfVoteRoot"'), 'Missing Admin self-vote tab');
  assert(adminHtml.includes('js/student.voting.js?v=3'), 'Missing student.voting.js?v=3 in admin.html');
  assert(adminHtml.includes('js/admin/admin.voting.js?v=3'), 'Missing admin.voting.js?v=3');
  assert(adminCore.includes('initAdminVotingView'), 'Missing initAdminVotingView in admin.core.js');
  assert(mig2.includes('ADD COLUMN IF NOT EXISTS candidate_mssvs text[] DEFAULT NULL'), 'Missing candidate_mssvs column');
});

console.log(`\nTotal voting checks passed: ${passed}`);
