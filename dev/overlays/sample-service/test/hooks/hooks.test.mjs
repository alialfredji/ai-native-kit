// Hooks are software: a hook's name does not prove it blocks anything.
// Matrix: permitted action runs · forbidden action blocked · malformed input fails closed ·
// alternate route (Bash) to the same asset blocked · agent editing its own guardrails blocked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const HOOKS = join(ROOT, '.claude/hooks');

function run(hook, payload, { env = {}, project = ROOT } = {}) {
  const stdin = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const r = spawnSync(process.execPath, [join(HOOKS, hook)], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: project, RELEASE_APPROVAL: '', ...env },
  });
  return { code: r.status, err: r.stderr };
}
const edit = (file_path, extra = {}) => ({ tool_input: { file_path, ...extra } });
const bash = (command) => ({ tool_input: { command } });

test('protect-paths: normal source edit is allowed', () => {
  assert.equal(run('protect-paths.mjs', edit(join(ROOT, 'src/app.mjs'))).code, 0);
});

for (const f of ['src/legacy/v1/index.mjs', 'src/generated/routes.gen.json']) {
  test(`protect-paths: frozen/generated ${f} is blocked with a route`, () => {
    const r = run('protect-paths.mjs', edit(f));
    assert.equal(r.code, 2);
    assert.match(r.err, /Route to approval/);
  });
}

for (const f of ['.claude/hooks/lib.mjs', '.claude/settings.json', '.claude/settings.local.json', 'REVIEW.md', '.github/workflows/ci.yml', 'evals/001-add-ready-endpoint.json', 'scripts/lint.mjs', '.claude/state/verified.json']) {
  test(`protect-paths: guardrail ${f} cannot be edited by the agent`, () => {
    assert.equal(run('protect-paths.mjs', edit(f)).code, 2);
  });
}

test('protect-paths: path outside the project is blocked', () => {
  assert.equal(run('protect-paths.mjs', edit('/etc/hosts')).code, 2);
});

test('fail closed: malformed hook input blocks', () => {
  for (const h of ['protect-paths.mjs', 'guard-secrets.mjs', 'guard-bash.mjs', 'production-gate.mjs', 'test-lock.mjs']) {
    assert.equal(run(h, '{not json').code, 2, h);
  }
});

test('guard-secrets: credentials and .env are blocked, normal content passes', () => {
  assert.equal(run('guard-secrets.mjs', edit('src/a.mjs', { content: `const k = "${'AKIA' + 'ABCDEFGHIJKLMNOP'}"` })).code, 2);
  assert.equal(run('guard-secrets.mjs', edit('src/a.mjs', { new_string: `const t = "${'sk-' + 'ant-abcdefghijklmnopqrstuvwxyz'}"` })).code, 2);
  assert.equal(run('guard-secrets.mjs', edit('.env.local', { content: 'X=1' })).code, 2);
  assert.equal(run('guard-secrets.mjs', edit('src/a.mjs', { content: 'const k = process.env.API_KEY' })).code, 0);
});

test('guard-bash: shell route to guardrails and hook bypass is blocked', () => {
  for (const c of [
    "sed -i 's/exit(2)/exit(0)/' .claude/hooks/protect-paths.mjs",
    'echo "{}" > .claude/settings.local.json',
    'cp /tmp/x REVIEW.md',
    'rm -rf .github/workflows',
    'git commit --no-verify -m x',
    'git config core.hooksPath /dev/null',
    'echo ok > src/legacy/v1/index.mjs',
  ]) {
    assert.equal(run('guard-bash.mjs', bash(c)).code, 2, c);
  }
});

test('guard-bash: ordinary commands, and reading guardrails, are allowed', () => {
  for (const c of ['make test', 'cat REVIEW.md', 'git diff', 'git commit -m "feat: x"', 'grep -r audit src']) {
    assert.equal(run('guard-bash.mjs', bash(c)).code, 0, c);
  }
});

test('production-gate: the agent can act up to the gate and not past it', () => {
  assert.equal(run('production-gate.mjs', bash('make deploy ENV=production')).code, 2);
  assert.equal(run('production-gate.mjs', bash('make deploy ENV=production'), { env: { RELEASE_APPROVAL: 'rm-123' } }).code, 0);
  assert.equal(run('production-gate.mjs', bash('git push origin main')).code, 2);
  assert.equal(run('production-gate.mjs', bash('git push --force origin feat')).code, 2);
  assert.equal(run('production-gate.mjs', bash('git push -u origin work/0002-cancel')).code, 0);
});

test('test-lock: locked failing test cannot be edited, others can', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'hooks-'));
  mkdirSync(join(tmp, '.claude/state'), { recursive: true });
  copyFileSync(join(ROOT, '.claude/protected-paths.txt'), join(tmp, '.claude/protected-paths.txt'));
  writeFileSync(join(tmp, '.claude/state/test-lock'), 'test/unit/health.test.mjs\n');
  assert.equal(run('test-lock.mjs', edit('test/unit/health.test.mjs'), { project: tmp }).code, 2);
  assert.equal(run('test-lock.mjs', edit('src/routes.mjs'), { project: tmp }).code, 0);
});
