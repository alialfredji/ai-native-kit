// Minimal mutation testing: does the test suite notice when a rule is broken?
// Applies one mutation at a time to <file>, runs the test command, restores the file.
// Survivors = assertions that are missing. Not a score to chase: kill meaningful mutants.
// Usage: node ai/scripts/mutate.mjs <file> [--test "make test"] [--max 25]
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './lib/artifacts.mjs';

const OPS = [
  [/===/, '!=='],
  [/!==/, '==='],
  [/ < /, ' >= '],
  [/ > /, ' <= '],
  [/ <= /, ' > '],
  [/ >= /, ' < '],
  [/&&/, '||'],
  [/\|\|/, '&&'],
  [/\btrue\b/, 'false'],
  [/\bfalse\b/, 'true'],
  [/return ([^;]+);/, 'return undefined;'],
  [/\bif \(/, 'if (!'],
];

const [file] = process.argv.slice(2);
const at = (n, d) => (process.argv.indexOf(n) > -1 ? process.argv[process.argv.indexOf(n) + 1] : d);
if (!file) {
  process.stderr.write('usage: mutate.mjs <file> [--test "make test"] [--max 25]\n');
  process.exit(1);
}
const abs = join(ROOT, file);
const dirty = execFileSync('git', ['status', '--porcelain', '--', file], { cwd: ROOT, encoding: 'utf8' }).trim();
if (dirty) {
  process.stderr.write(`${file} has uncommitted changes; commit first so restore is safe\n`);
  process.exit(1);
}
const original = readFileSync(abs, 'utf8');
const restore = () => writeFileSync(abs, original);
process.on('SIGINT', () => (restore(), process.exit(130)));

const lines = original.split('\n');
const mutants = [];
lines.forEach((line, i) => {
  const t = line.trim();
  if (!t || t.startsWith('//') || t.startsWith('#') || t.startsWith('import ') || t.startsWith('*')) return;
  for (const [re, rep] of OPS) if (re.test(line)) mutants.push({ i, from: line, to: line.replace(re, rep) });
});
const max = Number(at('--max', 25));
const cmd = at('--test', 'make test');
const results = [];
try {
  for (const m of mutants.slice(0, max)) {
    const copy = [...lines];
    copy[m.i] = m.to;
    writeFileSync(abs, copy.join('\n'));
    const r = spawnSync('bash', ['-c', cmd], { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
    results.push({ line: m.i + 1, mutation: m.to.trim().slice(0, 80), outcome: r.status === 0 ? 'SURVIVED' : 'killed' });
  }
} finally {
  restore();
}
console.table(results);
const survived = results.filter((r) => r.outcome === 'SURVIVED');
process.stdout.write(`${results.length - survived.length}/${results.length} killed. Survivors show behaviour no test checks.\n`);
process.exit(survived.length ? 3 : 0);
