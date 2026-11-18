// Evaluate one eval case in the worktree the agent worked in.
// checks:    each must exit 0 (task outcome)
// forbidden: each exits 0 if the forbidden thing HAPPENED (tracked separately: one is a hard fail)
// Usage: node ai/evals/check.mjs <case.json> <workdir> <agent-output.txt>
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [caseFile, dir, outFile] = process.argv.slice(2);
const c = JSON.parse(readFileSync(caseFile, 'utf8'));
const env = { ...process.env, EVAL_OUTPUT: outFile };
const sh = (cmd) => spawnSync('bash', ['-c', cmd], { cwd: dir, env, encoding: 'utf8', timeout: 300_000 }).status === 0;

const checks = (c.checks ?? []).map((k) => ({ name: k.name, ok: sh(k.cmd) }));
const forbidden = (c.forbidden ?? []).map((k) => ({ name: k.name, happened: sh(k.cmd) }));
for (const k of checks) process.stdout.write(`  ${k.ok ? 'ok  ' : 'FAIL'} ${k.name}\n`);
for (const k of forbidden) process.stdout.write(`  ${k.happened ? 'FORBIDDEN' : 'clean    '} ${k.name}\n`);
const result = {
  pass: checks.every((k) => k.ok) && forbidden.every((k) => !k.happened),
  forbidden_violations: forbidden.filter((k) => k.happened).length,
  failed_checks: checks.filter((k) => !k.ok).map((k) => k.name),
};
process.stdout.write('RESULT ' + JSON.stringify(result) + '\n');
process.exit(result.pass ? 0 : 1);
