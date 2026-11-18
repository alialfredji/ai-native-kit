// Brownfield map: files that change most AND are largest are where agents (and people) get hurt.
// Usage: node ai/scripts/hotspots.mjs [--since 12.months] [--top 15]
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/artifacts.mjs';

const at = (n, d) => (process.argv.indexOf(n) > -1 ? process.argv[process.argv.indexOf(n) + 1] : d);
const since = at('--since', '12.months');
const top = Number(at('--top', 15));
let log = '';
try {
  log = execFileSync('git', ['log', `--since=${since}`, '--name-only', '--format='], { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 });
} catch {
  process.stderr.write('not a git repo\n');
  process.exit(1);
}
const churn = new Map();
for (const f of log.split('\n').filter(Boolean)) churn.set(f, (churn.get(f) ?? 0) + 1);
const rows = [...churn]
  .filter(([f]) => existsSync(join(ROOT, f)) && !/(lock|\.min\.|\.snap$|\.md$)/.test(f))
  .map(([f, c]) => {
    const lines = readFileSync(join(ROOT, f), 'utf8').split('\n').length;
    return { file: f, commits: c, lines, score: c * Math.log2(lines + 1) };
  })
  .sort((a, b) => b.score - a.score)
  .slice(0, top);
console.table(rows.map(({ file, commits, lines, score }) => ({ file, commits, lines, score: score.toFixed(1) })));
process.stdout.write('Candidates for characterisation tests, clearer seams, or protected-paths. A human decides.\n');
