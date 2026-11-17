// Leading and lagging SDLC metrics, computed from git history (docs/METRICS.md).
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { existsSync } from 'node:fs';
import { ROOT, workItems, frontmatter } from './lib/artifacts.mjs';

const git = (...a) => {
  try {
    return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const commitTimes = (file) =>
  existsSync(file) ? git('log', '--follow', '--format=%ct', '--', relative(ROOT, file)).split('\n').filter(Boolean).map(Number).reverse() : [];
const hours = (a, b) => (a && b ? ((b - a) / 3600).toFixed(1) + 'h' : '-');

let accepted = 0;
let closed = 0;
const rows = [];
for (const w of workItems()) {
  const [it, st, pt] = ['intent.md', 'spec.md', 'plan.md'].map((f) => commitTimes(join(w.dir, f)));
  const status = frontmatter(join(w.dir, 'intent.md'))?.status;
  if (status === 'accepted') accepted++;
  if (status === 'rejected') closed++;
  rows.push({
    work: w.name,
    'intent->spec': hours(it[0], st[0]),
    'spec->plan': hours(st[0], pt[0]),
    'intent edits after spec': st[0] ? it.filter((t) => t > st[0]).length : '-',
    'spec rework after plan': pt[0] ? st.filter((t) => t > pt[0]).length : '-',
  });
}

const agentCommits = git('log', '--since=30.days', '--format=%H', '--grep=Co-Authored-By: Claude').split('\n').filter(Boolean).length;
const allCommits = git('log', '--since=30.days', '--format=%H').split('\n').filter(Boolean).length;

console.table(rows);
process.stdout.write(
  [
    `intent survival rate: ${accepted + closed ? Math.round((100 * accepted) / (accepted + closed)) + '%' : '-'} (${accepted} accepted / ${closed} rejected)`,
    `agent-coauthored commits (30d): ${agentCommits}/${allCommits}`,
    'Other metrics (review time, first-pass CI, DORA, concurrent sessions) come from your CI and OpenTelemetry export: see docs/METRICS.md',
  ].join('\n') + '\n',
);
