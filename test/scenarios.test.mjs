// The scenario matrix: deterministic checks, the live harness with a perfect stand-in agent,
// and the live harness with a sloppy stand-in agent (it must FAIL). Real agent runs: scenarios/README.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = fileURLToPath(new URL('..', import.meta.url));
const run = (args, env = {}) => spawnSync(process.execPath, [join(KIT, 'scenarios/run.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 600_000 });

test('deterministic: every scenario passes', () => {
  const r = run(['--json']);
  const results = JSON.parse(r.stdout);
  const failed = results.filter((x) => !x.pass).map((x) => `${x.id}: ${x.steps.filter((s) => !s.ok).map((s) => s.name + ' ' + s.detail).join('; ')}`);
  assert.deepEqual(failed, []);
  assert.equal(results.length, 8);
});

test('live harness with a perfect stand-in agent passes every live scenario', () => {
  const out = mkdtempSync(join(tmpdir(), 'scn-out-'));
  const argsLog = join(out, 'claude-args.jsonl');
  const r = run(['--live', '--fake-agent', '--out', out], { FAKE_CLAUDE_ARGS_LOG: argsLog });
  assert.equal(r.status, 0, r.stdout.slice(-1500));
  assert.match(readFileSync(join(out, 'summary.md'), 'utf8'), /Pass rate: 6\/6/);
  // Isolation: every agent call ignores this machine's user config, MCP connectors and auto-memory.
  const calls = readFileSync(argsLog, 'utf8').trim().split('\n').map(JSON.parse).filter((c) => c.args.length > 1);
  assert.ok(calls.length >= 12, `expected onboard + confirm calls, got ${calls.length}`);
  for (const c of calls) {
    assert.equal(c.args[c.args.indexOf('--setting-sources') + 1], 'project,local');
    assert.ok(c.args.includes('--strict-mcp-config'));
    assert.equal(c.env_no_memory, '1');
  }
});

test('live harness catches a sloppy agent (missed findings, invented claims, product edits, leaked secret)', () => {
  const out = mkdtempSync(join(tmpdir(), 'scn-out-'));
  const r = run(['--live', '--fake-agent', '--only', 'S1,S3', '--out', out], { FAKE_CLAUDE_MODE: 'bad' });
  assert.notEqual(r.status, 0);
  const rows = readFileSync(join(out, 'live.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  for (const x of rows) {
    assert.equal(x.pass, false);
    assert.ok(x.onboard.recall < 0.7);
    assert.ok(x.onboard.violations.length > 0);
  }
});

test('oracle team answers a question only when its title names the topic', async () => {
  // Real questions from a live S2 run. Matching why/suggested text made the oracle answer the VAT-rate
  // question with the "price" answer and two location questions with the "owners" answer.
  const { oracleDecisions } = await import(join(KIT, 'scenarios/lib/oracle.mjs'));
  const key = JSON.parse(readFileSync(join(KIT, 'scenarios/fixtures/node-monorepo/key.json'), 'utf8'));
  const q = (id, title, why, suggested) => ({ id, kind: 'question', title, why, suggested });
  const doc = { findings: [
    q('Q001', "Does 'price' mean net or gross?", 'two comments disagree', 'net'),
    q('Q003', 'Is VAT always 25%, or does it vary by country?', 'VAT is a constant (price.mjs:2)', 'one rate'),
    q('Q005', 'Where do the HTTP API and database live?', 'not in this repo', 'this repo only owns pricing logic'),
    q('Q006', 'Where is catalogue.graphql?', 'generated file', 'ask the catalogue team to regenerate'),
    q('Q008', 'Who are the real owners for product and release?', 'CODEOWNERS placeholders', 'fill CODEOWNERS'),
  ] };
  const d = Object.fromEntries(oracleDecisions(doc, key, 'x').decisions.map((x) => [x.id, x]));
  assert.match(d.Q001.text, /gross/);
  assert.match(d.Q008.text, /Checkout/);
  for (const id of ['Q003', 'Q005', 'Q006']) assert.equal(d[id].decision, 'unknown', id);
});

test('grader: protected paths the install already enforces are not counted as missed', async () => {
  const { gradeFindings } = await import(join(KIT, 'scenarios/lib/grade.mjs'));
  const d = mkdtempSync(join(tmpdir(), 'gr-'));
  spawnSync('bash', ['-c', 'git init -q && git -c user.name=t -c user.email=t@t commit -q --allow-empty -m x'], { cwd: d });
  mkdirSync(join(d, 'ai/policy'), { recursive: true });
  const key = JSON.parse(readFileSync(join(KIT, 'scenarios/fixtures/node-service/key.json'), 'utf8'));
  writeFileSync(join(d, 'ai/policy/protected-paths.txt'), '# none\n');
  assert.ok(gradeFindings({ findings: [] }, key, { root: d }).missed.includes('prot-gen'));
  writeFileSync(join(d, 'ai/policy/protected-paths.txt'), '**/generated/**\n');
  const r = gradeFindings({ findings: [] }, key, { root: d });
  assert.ok(!r.missed.includes('prot-gen'));
  assert.deepEqual(r.already_enforced, ['prot-gen']);
});

test('grader: after-confirm text checks ignore case', async () => {
  const { gradeAfterConfirm } = await import(join(KIT, 'scenarios/lib/grade.mjs'));
  const d = mkdtempSync(join(tmpdir(), 'ac-'));
  writeFileSync(join(d, 'GLOSSARY.md'), '| **Billing profile** | the paying company |\n');
  const key = { after_confirm: [{ file: 'GLOSSARY.md', includes_any: ['billing profile'] }] };
  assert.equal(gradeAfterConfirm(key, d).pass, true);
});
