// Zero-dependency linter: syntax + house rules. Swap for eslint when the repo grows.
// Usage: node scripts/lint.mjs [files...]   (no args = whole repo)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', '.git', 'out', 'generated', '.claude/state']);

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if ([...SKIP].some((s) => relative(root, p) === s || name === s)) continue;
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (p.endsWith('.mjs')) acc.push(p);
  }
  return acc;
}

const RULES = [
  { re: /console\.(log|debug|info)\(/, where: /^src\//, msg: 'use src/lib/log.mjs, not console.*' },
  { re: /\b(it|test|describe)\.only\(/, where: /^test\//, msg: '.only() left in test' },
  { re: /\b(it|test|describe)\.skip\(/, where: /^test\//, msg: 'never skip a failing test (CLAUDE.md)' },
  { re: /log\([^)]*\b(email|phone|personnummer)\b\s*[:,)]/, where: /^src\//, msg: 'possible PII in log call' },
  { re: /(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}|sk-ant-[A-Za-z0-9-]{20,})/, where: /./, msg: 'credential-like string' },
];

const args = process.argv.slice(2).filter((f) => f.endsWith('.mjs'));
const files = args.length ? args.map((f) => join(process.cwd(), f)) : walk(root);
const problems = [];

for (const file of files) {
  const rel = relative(root, file);
  if (rel === 'scripts/lint.mjs') continue;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (e) {
    problems.push(`${rel}: syntax error\n${e.stderr}`);
    continue;
  }
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const r of RULES) if (r.where.test(rel) && r.re.test(line)) problems.push(`${rel}:${i + 1}: ${r.msg}`);
  });
}

if (problems.length) {
  process.stderr.write(problems.join('\n') + `\nlint FAILED (${problems.length} problems)\n`);
  process.exit(1);
}
process.stdout.write(`lint ok (${files.length} files)\n`);
