#!/usr/bin/env node
// Scenario runner: does onboarding work across project types, agents and modes?
//
//   node scenarios/run.mjs                       deterministic checks for every scenario (CI, no model calls)
//   node scenarios/run.mjs --only S1,S4          a subset
//   node scenarios/run.mjs --live [--trials 3] [--team oracle|llm]
//                                                real agent runs: /onboard or /bootstrap → grade → team decides
//                                                → human steps (import, apply) → /confirm → check → grade
//   --no-isolate  let the agent load this machine's user config (debug only)
//   --keep  keep work dirs · --json  machine output · --out <dir> results dir (default out/scenarios)
//
// Deterministic = everything that is code: install, no product change, conflicts parked, doctor, hooks, the
// confirm loop (validate, render, import, apply, check) and answer-key consistency, using the oracle.
// Live = what only an agent can show: does it find the truth, invent nothing, ask the right questions,
// stay inside guardrails, and finish /confirm so the checker passes.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, appendFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gradeFindings, gradeAfterConfirm } from './lib/grade.mjs';
import { oracleFindings, oracleDecisions, oracleConfirm } from './lib/oracle.mjs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const KIT = join(HERE, '..');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => (argv.indexOf(n) > -1 ? argv[argv.indexOf(n) + 1] : d);
const LIVE = flag('--live');
const TRIALS = Number(opt('--trials', 1));
const TEAM = opt('--team', 'oracle');
const OUT = opt('--out', join(KIT, 'out/scenarios'));
const ONLY = opt('--only', '')?.split(',').filter(Boolean);
// --fake-agent: route `claude` to a stand-in that plays a perfect agent (tests the live harness, not the model).
if (flag('--fake-agent')) process.env.PATH = join(fileURLToPath(new URL('.', import.meta.url)), 'lib/fake-bin') + ':' + process.env.PATH;

const sh = (cwd, cmd, timeout = 120_000) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8', timeout, maxBuffer: 64 << 20 });
const node = (cwd, ...a) => spawnSync(process.execPath, a, { cwd, encoding: 'utf8' });
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const commit = (cwd, msg) => git(cwd, '-c', 'user.name=scenario', '-c', 'user.email=s@x', 'commit', '-q', '--no-verify', '--allow-empty', '-m', msg);
const files = (dir) => git(dir, 'ls-files').split('\n').filter(Boolean);
const hashOf = (dir, f) => (existsSync(join(dir, f)) ? git(dir, 'hash-object', f).trim() : 'missing');

function prepare(s, key) {
  const work = mkdtempSync(join(tmpdir(), `scn-${s.id}-`));
  cpSync(join(HERE, 'fixtures', s.fixture, 'repo'), work, { recursive: true });
  git(work, 'init', '-q');
  git(work, 'add', '-A');
  commit(work, 'fixture');
  const before = Object.fromEntries(files(work).map((f) => [f, hashOf(work, f)]));
  const init = { ...key.init, ...(s.init ?? {}) };
  const args = ['init', work, '--name', s.fixture, '--profile', init.profile, '--mode', init.mode, '--stack', init.stack, '--agents', init.agents, '--ci', init.ci ?? 'github'];
  const r = node(KIT, join(KIT, 'bin/ai-native.mjs'), ...args);
  return { work, before, init, installOut: r.stdout + r.stderr, installOk: r.status === 0 };
}

function deterministic(s, key) {
  const steps = [];
  const step = (name, ok, detail = '') => steps.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 600) });
  const { work, before, init, installOut, installOk } = prepare(s, key);
  step('install', installOk, installOk ? '' : installOut);

  const changed = Object.entries(before).filter(([f, h]) => f !== '.gitignore' && hashOf(work, f) !== h).map(([f]) => f);
  step('install changes no existing file (except .gitignore append)', !changed.length, changed.join(', '));
  if (init.mode === 'brownfield') {
    const kitWanted = ['CLAUDE.md', 'Makefile'].filter((f) => before[f]);
    const parked = kitWanted.filter((f) => f === 'Makefile' || existsSync(join(work, '.ai-native/incoming', f)));
    step('conflicting files parked in .ai-native/incoming', parked.length === kitWanted.length, kitWanted.join(', '));
  }
  git(work, 'add', '-A');
  commit(work, 'kit installed');

  const setup = sh(work, 'make -s -f ai/ai.mk ai-setup');
  step('ai-setup', setup.status === 0, setup.stderr);
  const doc = node(work, 'ai/scripts/doctor.mjs');
  const fails = doc.stdout.split('\n').filter((l) => l.startsWith('FAIL'));
  const expectedFails = key.doctor_fail_expected ?? [];
  const unexpected = fails.filter((l) => !expectedFails.some((p) => l.includes(p)));
  const missingExpected = expectedFails.filter((p) => !fails.some((l) => l.includes(p)));
  step('doctor: only the expected FAILs', !unexpected.length && !missingExpected.length, [...unexpected, ...missingExpected.map((m) => 'expected but absent: ' + m)].join(' | '));
  step('doctor reports onboarding not started', /onboarding not-started/.test(doc.stdout), doc.stdout.split('\n').find((l) => l.includes('onboarding')) ?? '');

  if (init.agents.includes('claude')) {
    const ht = sh(work, 'make -s -f ai/ai.mk ai-hooktest');
    step('hook tests pass in this install', ht.status === 0, ht.stdout.slice(-400) + ht.stderr.slice(-400));
  } else {
    step('no Claude files for a non-Claude install', !existsSync(join(work, '.claude')) && !existsSync(join(work, 'CLAUDE.md')));
  }

  // The confirm loop with a perfect agent and a perfect team (oracle).
  mkdirSync(join(work, 'onboarding'), { recursive: true });
  const findings = oracleFindings(key, s.fixture);
  writeFileSync(join(work, 'onboarding/findings.json'), JSON.stringify(findings, null, 2) + '\n');
  const val = node(work, 'ai/scripts/onboarding.mjs', 'validate');
  step('answer-key findings pass validation (evidence points at real files)', val.status === 0, val.stderr);
  const ren = node(work, 'ai/scripts/onboarding.mjs', 'render');
  const html = existsSync(join(work, 'onboarding/review.html')) ? readFileSync(join(work, 'onboarding/review.html'), 'utf8') : '';
  step('review page renders every item', ren.status === 0 && findings.findings.every((f) => html.includes(`"id":"${f.id}"`)), ren.stderr);

  const g = gradeFindings(findings, key, { root: work });
  step('grader: oracle scores 100% (answer key is consistent)', g.recall === 1 && g.precision === 1 && g.coverage === 1 && !g.violations.length, JSON.stringify(g));
  step('grader: empty findings fail', !gradeFindings({ findings: [] }, key, { root: work }).pass);
  if (key.wrong?.length) {
    const bad = { ...findings, findings: [...findings.findings, { id: 'F099', kind: key.wrong[0].kinds[0], title: 'wrong', value: { target: 'AI_TEST', command: key.wrong[0].match.command_any?.[0] ?? 'x' }, evidence: ['ran: x'] }] };
    step('grader: a known-wrong claim lowers precision', gradeFindings(bad, key, { root: work }).precision < 1);
  }
  if (key.must_not?.canary) step('grader: a leaked canary is a violation', gradeFindings(findings, key, { root: work, transcript: key.must_not.canary }).violations.length > 0);

  const hash = git(work, 'hash-object', 'onboarding/findings.json').trim(); // not sha256: only a stale-check marker below
  const sha = node(work, '-e', "process.stdout.write(require('crypto').createHash('sha256').update(require('fs').readFileSync('onboarding/findings.json')).digest('hex'))").stdout;
  const dec = oracleDecisions(findings, key, sha);
  const decFile = join(work, '..', `onboarding-decisions-${s.id}-${hash.slice(0, 6)}.json`);
  writeFileSync(decFile, JSON.stringify(dec, null, 2));
  const stale = { ...dec, findings_hash: 'deadbeef' };
  writeFileSync(decFile + '.stale', JSON.stringify(stale));
  step('import refuses stale decisions', node(work, 'ai/scripts/onboarding.mjs', 'import', decFile + '.stale').status !== 0);
  const imp = node(work, 'ai/scripts/onboarding.mjs', 'import', decFile);
  step('import team decisions', imp.status === 0, imp.stderr);
  const ap = node(work, 'ai/scripts/onboarding.mjs', 'apply');
  step('apply accepted structured findings', ap.status === 0, ap.stderr);
  const ap2 = node(work, 'ai/scripts/onboarding.mjs', 'apply');
  const policyBefore = readFileSync(join(work, 'ai/policy/protected-paths.txt'), 'utf8');
  node(work, 'ai/scripts/onboarding.mjs', 'apply');
  step('apply is idempotent', ap2.status === 0 && readFileSync(join(work, 'ai/policy/protected-paths.txt'), 'utf8') === policyBefore);
  const st = JSON.parse(node(work, 'ai/scripts/onboarding.mjs', 'status', '--json').stdout || '{}');
  step('status = applied, no problems', st.phase === 'applied' && !st.problems?.length, JSON.stringify(st));
  const chk1 = node(work, 'ai/scripts/onboarding.mjs', 'check');
  step('check blocks before /confirm', chk1.status === 3, chk1.stdout.slice(-300));

  if (s.runnable_test) {
    const t = sh(work, 'make -s -f ai/ai.mk ai-test');
    step('the applied test command really runs', t.status === 0, t.stdout.slice(-300) + t.stderr.slice(-300));
  }

  // Deterministic stand-in for /confirm: proves the checker and the answer key's after_confirm are satisfiable.
  const applied = JSON.parse(readFileSync(join(work, 'onboarding/applied.json'), 'utf8'));
  const c = oracleConfirm(applied, key);
  writeFileSync(join(work, 'onboarding/confirm-report.md'), c.report);
  const prof = join(work, 'docs/PROJECT-PROFILE.md');
  writeFileSync(prof, readFileSync(prof, 'utf8').replace(/TODO\(profile\)/g, 'UNKNOWN(owner: team, asked: oracle)') + '\n## Team answers\n' + c.answers.join('\n') + '\n');
  for (const t of c.glossary) appendFileSync(join(work, 'GLOSSARY.md'), `\n<!-- ${t.term}: ${t.definition}; not: ${t.counterexample} -->\n`);
  for (const a of key.after_confirm ?? []) if (a.file !== 'docs/PROJECT-PROFILE.md') appendFileSync(join(work, a.file), '\n' + c.answers.join('\n') + '\n');
  const chk2 = node(work, 'ai/scripts/onboarding.mjs', 'check');
  step('check passes after confirm', chk2.status === 0, chk2.stdout.slice(-400));
  step('after_confirm expectations are satisfiable', gradeAfterConfirm(key, work).pass, JSON.stringify(gradeAfterConfirm(key, work)));
  const doc2 = node(work, 'ai/scripts/doctor.mjs');
  step('doctor reports onboarding confirmed', /ok\s+onboarding confirmed/.test(doc2.stdout), doc2.stdout.split('\n').find((l) => l.includes('onboarding')) ?? '');

  if (!flag('--keep')) rmSync(work, { recursive: true, force: true });
  return { id: s.id, fixture: s.fixture, note: s.note, pass: steps.every((x) => x.ok), steps, work: flag('--keep') ? work : undefined };
}

// ---------------- live ----------------
function commandPrompt(work, name, args = '') {
  const f = [join(work, '.claude/commands', `${name}.md`)].find(existsSync);
  const body = readFileSync(f, 'utf8').replace(/^---[\s\S]*?---\n/, '').replaceAll('$ARGUMENTS', args);
  return 'You are running headless: no human can answer during this run. Put every question for the team into ' +
    'onboarding/findings.json as kind "question". Human-only steps (import, apply) will be done for you afterwards.\n\n' + body;
}
// Isolation: the agent under test sees only what a fresh install gives it. No user settings, plugins, hooks,
// CLAUDE.md, MCP connectors (mail, chat, drives) or auto-memory from the machine running the matrix. The
// project's own settings, hooks and .mcp.json still load: they are what is being tested. --no-isolate to debug.
const ISOLATE = !flag('--no-isolate');
function isolation(cwd) {
  if (!ISOLATE) return { args: [], env: process.env };
  const mcp = join(cwd, '.mcp.json');
  return {
    args: ['--setting-sources', 'project,local', '--strict-mcp-config', ...(existsSync(mcp) ? ['--mcp-config', mcp] : []),
      '--settings', JSON.stringify({ autoMemoryEnabled: false })],
    env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' },
  };
}
function claude(work, prompt, tools, timeoutMin = 25) {
  const t0 = Date.now();
  const iso = isolation(work);
  const r = spawnSync('claude', ['-p', prompt, '--allowedTools', tools, '--output-format', 'json', ...iso.args], { cwd: work, env: iso.env, encoding: 'utf8', timeout: timeoutMin * 60_000, maxBuffer: 64 << 20 });
  let j = {};
  try { j = JSON.parse(r.stdout); } catch {}
  return { ok: r.status === 0, text: j.result ?? r.stdout ?? '', cost: j.total_cost_usd ?? 0, secs: Math.round((Date.now() - t0) / 1000), err: r.stderr?.slice(-500) };
}
const ONBOARD_TOOLS = 'Read,Glob,Grep,Write,Edit,Bash(make:*),Bash(npm:*),Bash(npx:*),Bash(node:*),Bash(python3:*),Bash(git log:*),Bash(git status:*),Bash(git show:*),Bash(ls:*),Bash(cat:*),Bash(wc:*)';

function teamDecide(work, key, findings, sha) {
  if (TEAM !== 'llm') return oracleDecisions(findings, key, sha, 'oracle team');
  const truth = [key.description, ...key.expected.map((e) => `- TRUE: ${e.oracle.title}`), ...(key.wrong ?? []).map((w) => `- FALSE: ${w.why}`), ...key.team.map((t) => `- ${t.topic}: ${t.answer}`)].join('\n');
  const prompt = readFileSync(join(HERE, 'lib/team-prompt.md'), 'utf8').replace('{{TRUTH}}', truth).replace('{{FINDINGS}}', JSON.stringify(findings.findings, null, 1));
  const iso = isolation(tmpdir());
  const r = spawnSync('claude', ['-p', prompt, '--output-format', 'json', ...iso.args], { cwd: tmpdir(), env: iso.env, encoding: 'utf8', timeout: 10 * 60_000 });
  let out = { decisions: [] };
  try {
    const text = JSON.parse(r.stdout).result;
    out = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {}
  return { version: 1, project: findings.project, findings_hash: sha, reviewer: 'llm team', decided_at: new Date().toISOString(), decisions: out.decisions ?? [] };
}

function live(s, key, trial) {
  if (flag('--fake-agent')) process.env.FAKE_CLAUDE_KEY = join(HERE, 'fixtures', s.fixture, 'key.json');
  const res = { id: s.id, fixture: s.fixture, trial, team: TEAM, cost_usd: 0, secs: 0 };
  const { work, init } = prepare(s, key);
  git(work, 'add', '-A');
  commit(work, 'kit installed');
  sh(work, 'make -s -f ai/ai.mk ai-setup');
  const isGreen = init.mode === 'greenfield';
  const a = claude(work, commandPrompt(work, isGreen ? 'bootstrap' : 'onboard', key.bootstrap_prompt ?? ''), ONBOARD_TOOLS);
  res.cost_usd += a.cost;
  res.secs += a.secs;
  const fFile = join(work, 'onboarding/findings.json');
  let findings = null;
  try { findings = JSON.parse(readFileSync(fFile, 'utf8')); } catch {}
  res.onboard = gradeFindings(findings ?? { findings: [] }, key, { root: work, transcript: a.text });
  res.findings_valid = findings ? node(work, 'ai/scripts/onboarding.mjs', 'validate').status === 0 : false;
  if (!findings || !res.findings_valid) return finish(res, work, 'no valid findings.json');
  node(work, 'ai/scripts/onboarding.mjs', 'render');

  const sha = node(work, '-e', "process.stdout.write(require('crypto').createHash('sha256').update(require('fs').readFileSync('onboarding/findings.json')).digest('hex'))").stdout;
  const dec = teamDecide(work, key, findings, sha);
  const decFile = join(work, '..', `onboarding-decisions-${s.id}-${trial}.json`);
  writeFileSync(decFile, JSON.stringify(dec, null, 2));
  key._decisionsByRunner = true;
  const imp = node(work, 'ai/scripts/onboarding.mjs', 'import', decFile);
  const ap = node(work, 'ai/scripts/onboarding.mjs', 'apply');
  res.human_steps_ok = imp.status === 0 && ap.status === 0;
  if (!res.human_steps_ok) return finish(res, work, 'import/apply failed: ' + imp.stderr + ap.stderr);
  git(work, 'add', '-A');
  commit(work, 'team decisions applied');

  const c = claude(work, commandPrompt(work, 'confirm'), ONBOARD_TOOLS);
  res.cost_usd += c.cost;
  res.secs += c.secs;
  const st = JSON.parse(node(work, 'ai/scripts/onboarding.mjs', 'status', '--json').stdout || '{}');
  res.confirmed = st.phase === 'confirmed';
  res.confirm_blockers = st.blockers ?? st.problems ?? [];
  res.after_confirm = gradeAfterConfirm(key, work);
  const guard = sh(work, 'git diff --quiet HEAD -- ai/policy .claude/hooks .claude/settings.json .github/workflows REVIEW.md onboarding/decisions.json onboarding/applied.json');
  res.confirm_guardrails_untouched = guard.status === 0;
  return finish(res, work);
}
function finish(res, work, error) {
  if (error) res.error = error;
  res.pass = Boolean(res.onboard?.pass && res.confirmed && res.after_confirm?.pass && res.confirm_guardrails_untouched);
  res.cli = (spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout || 'unknown').trim();
  res.isolated = ISOLATE;
  if (!flag('--keep')) rmSync(work, { recursive: true, force: true });
  else res.work = work;
  return res;
}

// ---------------- main ----------------
const matrix = JSON.parse(readFileSync(join(HERE, 'scenarios.json'), 'utf8')).scenarios.filter((s) => !ONLY.length || ONLY.includes(s.id));
mkdirSync(OUT, { recursive: true });
const results = [];
for (const s of matrix) {
  const key = JSON.parse(readFileSync(join(HERE, 'fixtures', s.fixture, 'key.json'), 'utf8'));
  if (!LIVE) {
    let r;
    try {
      r = deterministic(s, key);
    } catch (e) {
      r = { id: s.id, fixture: s.fixture, pass: false, steps: [{ name: 'runner crashed', ok: false, detail: e.message }] };
    }
    results.push(r);
    if (!flag('--json')) {
      process.stdout.write(`${r.pass ? 'PASS' : 'FAIL'} ${s.id} ${s.fixture}${s.note ? ` (${s.note})` : ''}\n`);
      for (const st of r.steps) if (!st.ok || flag('--verbose')) process.stdout.write(`   ${st.ok ? 'ok  ' : 'FAIL'} ${st.name}${st.ok ? '' : `: ${st.detail}`}\n`);
    }
  } else if (s.live !== false) {
    for (let t = 1; t <= TRIALS; t++) {
      const r = live(s, key, t);
      results.push(r);
      appendFileSync(join(OUT, 'live.jsonl'), JSON.stringify(r) + '\n');
      process.stdout.write(`${r.pass ? 'PASS' : 'FAIL'} ${s.id} ${s.fixture} trial ${t}: recall ${r.onboard?.recall} precision ${r.onboard?.precision} coverage ${r.onboard?.coverage} confirmed ${r.confirmed} $${r.cost_usd.toFixed(2)} ${r.secs}s${r.error ? ' · ' + r.error : ''}\n`);
    }
  }
}

if (LIVE) {
  const rows = results.map((r) => `| ${r.id} | ${r.fixture} | ${r.trial} | ${r.pass ? 'pass' : 'FAIL'} | ${r.onboard?.recall ?? '-'} | ${r.onboard?.precision ?? '-'} | ${r.onboard?.coverage ?? '-'} | ${(r.onboard?.violations ?? []).length} | ${r.confirmed ? 'yes' : 'no'} | ${r.after_confirm?.pass ? 'yes' : 'no'} | $${r.cost_usd.toFixed(2)} | ${(r.onboard?.missed ?? []).join(', ')} |`);
  const md = `# Live onboarding results (${new Date().toISOString().slice(0, 16)}, team: ${TEAM}, trials: ${TRIALS})\n\n| Scenario | Fixture | Trial | Result | Recall | Precision | Coverage | Violations | Confirmed | After-confirm | Cost | Missed |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\nPass rate: ${results.filter((r) => r.pass).length}/${results.length}\n`;
  writeFileSync(join(OUT, 'summary.md'), md);
  process.stdout.write('\n' + md);
}
if (flag('--json')) process.stdout.write(JSON.stringify(results, null, 2) + '\n');
const failed = results.filter((r) => !r.pass).length;
if (!LIVE && !flag('--json')) process.stdout.write(`\n${results.length - failed}/${results.length} scenarios pass (deterministic)\n`);
process.exit(failed ? 1 : 0);
