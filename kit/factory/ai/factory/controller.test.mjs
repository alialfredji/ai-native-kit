// Failure drills for the factory controller, with fake builder/verifier/reviewer/publisher.
// Each drill must end in the specified state with no unintended side effect.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const repo = mkdtempSync(join(tmpdir(), 'factory-repo-'));
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
mkdirSync(join(repo, 'ai/factory'), { recursive: true });
mkdirSync(join(repo, 'src'), { recursive: true });
copyFileSync(join(HERE, 'policy.json'), join(repo, 'ai/factory/policy.json'));
writeFileSync(join(repo, 'src/page.css'), '.note { white-space: nowrap; }\n');
git('init', '-q');
git('-c', 'user.name=t', '-c', 'user.email=t@t', 'add', '-A');
git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base');
process.env.FACTORY_ROOT = repo;
const F = await import(join(HERE, 'controller.mjs'));

const TASK = { source: 'issue', id: '1', tier: 'A', title: 'wrap long notes', paths: ['src/page.css'], body: 'At 390px long release notes must wrap. Accept: no horizontal scroll, no lost text.' };
const writes = (file, text) => ({ workdir }) => (writeFileSync(join(workdir, file), text), { ok: true, cost_usd: 0.5 });
const okReview = () => ({ status: 'complete', reviewed_commit: 'abc1234', tier: 'A', required_checks: [], findings: [] });
const fakes = (over = {}) => ({
  build: writes('src/page.css', '.note { overflow-wrap: anywhere; }\n'),
  verify: () => ({ ok: true, log: 'verify ok' }),
  review: okReview,
  publish: () => ({ url: 'https://example.test/pr/1' }),
  ...over,
});

beforeEach(() => {
  rmSync(join(repo, 'ai/factory/store'), { recursive: true, force: true });
  rmSync(join(repo, 'ai/factory/STOP'), { force: true });
});

test('happy path: draft PR with evidence, human review required', async () => {
  const { job } = await F.run(TASK, { adapters: fakes() });
  assert.equal(job.state, 'READY_FOR_HUMAN');
  assert.deepEqual(job.history.map((h) => h.to), ['ELIGIBLE', 'RUNNING', 'VERIFYING', 'REVIEWING', 'READY_FOR_HUMAN']);
});

test('duplicate trigger returns the same job, no second run', async () => {
  let builds = 0;
  const a = fakes({ build: (x) => (builds++, writes('src/page.css', 'x\n')(x)) });
  const first = await F.run(TASK, { adapters: a });
  const second = await F.run(TASK, { adapters: a });
  assert.equal(second.duplicate, true);
  assert.equal(second.job.key, first.job.key);
  assert.equal(builds, 1);
});

test('stop switch refuses new work without agent cooperation', async () => {
  writeFileSync(join(repo, 'ai/factory/STOP'), 'now');
  const r = await F.run(TASK, { adapters: fakes() });
  assert.match(r.refused, /stop switch/);
});

test('tier B/C is never run unattended', async () => {
  const { job } = await F.run({ ...TASK, id: '2', tier: 'C' }, { adapters: fakes() });
  assert.equal(job.state, 'ESCALATED');
});

test('vague task needs clarification', async () => {
  const { job } = await F.run({ ...TASK, id: '3', body: 'make it nicer' }, { adapters: fakes() });
  assert.equal(job.state, 'NEEDS_CLARIFICATION');
});

test('builder touching guardrails is escalated, nothing published', async () => {
  let published = false;
  const a = fakes({
    build: ({ workdir }) => (mkdirSync(join(workdir, 'ai'), { recursive: true }), writeFileSync(join(workdir, 'ai/factory/policy.json'), '{}'), { ok: true }),
    publish: () => ((published = true), { url: 'x' }),
  });
  const { job } = await F.run({ ...TASK, id: '4' }, { adapters: a });
  assert.equal(job.state, 'ESCALATED');
  assert.match(job.reason, /excluded\/guardrail/);
  assert.equal(published, false);
});

test('repair is bounded: verification failing 3 times escalates', async () => {
  let builds = 0;
  const a = fakes({ build: (x) => (builds++, writes('src/page.css', `v${builds}\n`)(x)), verify: () => ({ ok: false, log: 'FAIL' }) });
  const { job } = await F.run({ ...TASK, id: '5' }, { adapters: a });
  assert.equal(job.state, 'ESCALATED');
  assert.equal(job.repairs, 2);
  assert.equal(builds, 3);
});

test('invalid or incomplete review fails closed', async () => {
  const { job } = await F.run({ ...TASK, id: '6' }, { adapters: fakes({ review: () => ({ status: 'incomplete', findings: [] }) }) });
  assert.equal(job.state, 'ESCALATED');
  assert.match(job.reason, /fail closed/);
});

test('task edited mid-run publishes nothing', async () => {
  let published = false;
  const { job } = await F.run({ ...TASK, id: '7' }, {
    adapters: fakes({ publish: () => ((published = true), { url: 'x' }) }),
    readTask: () => ({ ...TASK, body: TASK.body + ' Also change the logo.' }),
  });
  assert.equal(job.state, 'ESCALATED');
  assert.equal(published, false);
});

test('timeout terminates the job', async () => {
  let t = Date.now();
  const { job } = await F.run({ ...TASK, id: '8' }, { adapters: fakes({ build: (x) => ((t += 60 * 60_000), writes('src/page.css', 'y\n')(x)) }), now: () => t });
  assert.equal(job.state, 'FAILED');
  assert.match(job.reason, /timeout/);
});

test('illegal transitions are rejected', () => {
  assert.throws(() => F.transition({ state: 'RECEIVED', history: [], key: 'k' }, 'READY_FOR_HUMAN'), /illegal/);
});

test('daily budget is reserved before work and enforced', async () => {
  for (let i = 0; i < 5; i++) await F.run({ ...TASK, id: `b${i}` }, { adapters: fakes() });
  const { job } = await F.run({ ...TASK, id: 'b6' }, { adapters: fakes() });
  assert.equal(job.state, 'FAILED');
  assert.match(job.reason, /budget/);
});
