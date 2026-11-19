// The scenario matrix: deterministic checks, the live harness with a perfect stand-in agent,
// and the live harness with a sloppy stand-in agent (it must FAIL). Real agent runs: scenarios/README.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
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
  const r = run(['--live', '--fake-agent', '--out', out]);
  assert.equal(r.status, 0, r.stdout.slice(-1500));
  assert.match(readFileSync(join(out, 'summary.md'), 'utf8'), /Pass rate: 6\/6/);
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
