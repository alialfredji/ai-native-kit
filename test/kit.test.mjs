// Kit tests: the installer, the policy scripts, and the generated example actually working.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync, readdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = join(ROOT, 'bin/ai-native.mjs');
const tmp = (p) => mkdtempSync(join(tmpdir(), p));
const init = (dir, ...args) => execFileSync(process.execPath, [CLI, 'init', dir, ...args], { encoding: 'utf8' });
const sh = (cwd, cmd) => spawnSync('bash', ['-c', cmd], { cwd, encoding: 'utf8' });
const gitInit = (d) => sh(d, 'git init -q && git add -A && git -c user.name=t -c user.email=t@t commit -qm init');
const allText = (dir) => {
  const out = [];
  (function walk(d) {
    for (const n of readdirSync(d)) {
      if (n === '.git' || n === 'node_modules') continue;
      const p = join(d, n);
      try { readdirSync(p); walk(p); } catch { if (/\.(md|json|yml|mk|mdc|txt)$/.test(n) || n === 'Makefile') out.push([p, readFileSync(p, 'utf8')]); }
    }
  })(dir);
  return out;
};

test('greenfield: every profile renders without leftover placeholders', () => {
  for (const profile of ['script', 'website', 'service', 'automation', 'mobile', 'regulated']) {
    const d = join(tmp('gf-'), 'p');
    init(d, '--profile', profile, '--stack', 'node', '--agents', 'claude,codex,cursor,copilot');
    for (const [p, t] of allText(d)) {
      const left = t.match(/\{\{[A-Z_]+\}\}/);
      assert.equal(left, null, `${profile}: ${p} has ${left}`);
    }
    assert.ok(existsSync(join(d, 'AGENTS.md')));
    assert.equal(existsSync(join(d, 'managed-settings')), profile === 'regulated', `${profile} managed settings`);
    assert.equal(existsSync(join(d, 'ai/maintain')), ['service', 'automation', 'mobile', 'regulated'].includes(profile));
  }
});

test('greenfield: adapters point to AGENTS.md, settings deny every guardrail', () => {
  const d = join(tmp('gf-'), 'p');
  init(d, '--stack', 'node,playwright', '--agents', 'claude,codex,cursor,copilot');
  assert.match(readFileSync(join(d, 'CLAUDE.md'), 'utf8'), /^@AGENTS\.md/);
  assert.match(readFileSync(join(d, '.cursor/rules/agents.mdc'), 'utf8'), /AGENTS\.md/);
  assert.match(readFileSync(join(d, '.github/copilot-instructions.md'), 'utf8'), /AGENTS\.md/);
  const s = JSON.parse(readFileSync(join(d, '.claude/settings.json'), 'utf8'));
  for (const g of ['ai/**', '.claude/hooks/**', 'REVIEW.md', '.github/workflows/**']) assert.ok(s.permissions.deny.includes(`Edit(./${g})`), g);
  assert.ok(JSON.parse(readFileSync(join(d, '.mcp.json'), 'utf8')).mcpServers.playwright);
  assert.ok(readFileSync(join(d, 'docs/TOOLS.md'), 'utf8').includes('playwright'));
});

test('greenfield: re-running init is idempotent', () => {
  const d = join(tmp('gf-'), 'p');
  init(d, '--stack', 'node');
  const out = init(d, '--stack', 'node', '--force');
  assert.match(out, /written 0, unchanged \d+, conflicts 0/);
});

test('dry run writes nothing', () => {
  const d = join(tmp('dry-'), 'p');
  init(d, '--dry-run');
  assert.deepEqual(readdirSync(d), []);
});

test('brownfield: never overwrites, parks conflicts, uses ai/ai.mk commands', () => {
  const d = tmp('bf-');
  writeFileSync(join(d, 'Makefile'), 'test:\n\t@echo legacy\n');
  writeFileSync(join(d, 'CLAUDE.md'), '# mine\n');
  init(d, '--stack', 'python', '--agents', 'claude');
  assert.equal(readFileSync(join(d, 'Makefile'), 'utf8'), 'test:\n\t@echo legacy\n');
  assert.equal(readFileSync(join(d, 'CLAUDE.md'), 'utf8'), '# mine\n');
  assert.ok(existsSync(join(d, '.ai-native/incoming/CLAUDE.md')));
  assert.match(readFileSync(join(d, 'AGENTS.md'), 'utf8'), /make -f ai\/ai\.mk ai-verify/);
  assert.equal(JSON.parse(readFileSync(join(d, 'ai/policy/boundaries.json'), 'utf8')).rules.length, 0, 'brownfield starts with no boundary rules');
  gitInit(d);
  const doc = sh(d, 'make -s -f ai/ai.mk ai-setup && node ai/scripts/doctor.mjs');
  assert.match(doc.stdout, /incoming\/CLAUDE\.md/, 'doctor points at the parked kit file');
});

test('classify: rules set the minimum tier; docs-only only when all files are docs', async () => {
  const d = join(tmp('cl-'), 'p');
  init(d, '--profile', 'script', '--stack', 'node');
  const c = (files) => JSON.parse(execFileSync(process.execPath, [join(d, 'ai/scripts/classify-change.mjs'), '--files', files, '--json'], { encoding: 'utf8' }));
  assert.equal(c('README.md,docs/x.md').tier, 'A');
  assert.equal(c('src/auth/login.ts').tier, 'C');
  assert.equal(c('package.json').tier, 'B');
  assert.equal(c('.claude/settings.json').tier, 'C');
  assert.equal(c('README.md,src/util.ts').triggers.some((t) => t.id === 'docs-only'), false);
});

test('validate-review: fails closed on wrong commit, incomplete status, dropped checks', async () => {
  const { validateReport } = await import(join(ROOT, 'kit/core/ai/scripts/validate-review.mjs'));
  const ok = { reviewed_commit: 'abc1234', status: 'complete', tier: 'B', required_checks: ['security review'], findings: [] };
  assert.deepEqual(validateReport(ok, { commit: 'abc1234def', required: ['security review'] }), []);
  assert.ok(validateReport({ ...ok, status: 'incomplete' }).length);
  assert.ok(validateReport(ok, { commit: 'fff0000' }).length);
  assert.ok(validateReport({ ...ok, required_checks: [] }, { required: ['security review'] }).length);
  assert.ok(validateReport({ ...ok, findings: [{ location: 'a', severity: 'important' }] }).length);
});

test('boundaries: forbidden import is caught', () => {
  const d = join(tmp('bd-'), 'p');
  init(d, '--stack', 'node');
  mkdirSync(join(d, 'src/ui'), { recursive: true });
  mkdirSync(join(d, 'src/db'), { recursive: true });
  writeFileSync(join(d, 'src/db/client.js'), 'export const q = 1;\n');
  writeFileSync(join(d, 'src/ui/page.js'), "import { q } from '../db/client.js';\n");
  const r = sh(d, 'node ai/scripts/check-boundaries.mjs');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /src\/ui\/page\.js imports src\/db\/client\.js/);
});

test('example sample-service: make verify passes and doctor reports 0 fail', () => {
  const d = join(tmp('ex-'), 'sample');
  cpSync(join(ROOT, 'examples/sample-service'), d, { recursive: true });
  gitInit(d);
  const v = sh(d, 'make -s setup && make -s verify');
  assert.equal(v.status, 0, v.stdout.slice(-2000) + v.stderr.slice(-2000));
  assert.match(v.stdout, /verify ok/);
  const doc = sh(d, 'node ai/scripts/doctor.mjs');
  assert.equal(doc.status, 0, doc.stdout);
});

test('scripts run (and fail closed) from a path with a space, reached through a symlink', () => {
  // Regression: a `file://${argv[1]}` main guard made scripts exit 0 doing nothing on macOS (/var is a
  // symlink) and in any path with a space. Linux CI never saw it.
  const base = tmp('sp-');
  const real = join(base, 'My Projects', 'p');
  init(real, '--profile', 'script', '--stack', 'node');
  const link = join(base, 'link');
  symlinkSync(join(base, 'My Projects'), link);
  const via = join(link, 'p');
  const run = (script, ...a) => spawnSync(process.execPath, [join(via, 'ai/scripts', script), ...a], { cwd: via, encoding: 'utf8' });
  const c = run('classify-change.mjs', '--files', 'src/auth/login.ts', '--json');
  assert.equal(c.status, 0, c.stderr);
  assert.equal(JSON.parse(c.stdout).tier, 'C');
  mkdirSync(join(via, 'onboarding'), { recursive: true });
  writeFileSync(join(via, 'onboarding/findings.json'), JSON.stringify({ version: 1, project: 'p', findings: [{ id: 'Q001', kind: 'question', title: 'q' }] }));
  const v = run('onboarding.mjs', 'validate');
  assert.equal(v.status, 1, 'invalid findings must fail, not silently pass');
});
