// Leading and lagging SDLC metrics, computed from git history (docs/METRICS.md).
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

// Denominators that include failures (fieldbook): factory runs and eval trials, when present.
const store = join(ROOT, 'ai/factory/store');
if (existsSync(store)) {
  const jobs = readdirSync(store).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(store, f), 'utf8')));
  const accepted = jobs.filter((j) => j.outcome === 'accepted').length;
  const cost = jobs.reduce((s, j) => s + (j.cost_usd ?? 0), 0);
  const humanMin = jobs.reduce((s, j) => s + (j.human_minutes ?? 0), 0);
  if (jobs.length) {
    process.stdout.write(
      `factory: accepted-result rate ${accepted}/${jobs.length} (${Math.round((100 * accepted) / jobs.length)}%), ` +
        `cost per accepted change $${accepted ? (cost / accepted).toFixed(2) : '-'} (all runs counted), ` +
        `human minutes per accepted change ${accepted ? (humanMin / accepted).toFixed(0) : '-'}\n`,
    );
  }
}
const evalLog = join(ROOT, 'out/evals/results.jsonl');
if (existsSync(evalLog)) {
  const rs = readFileSync(evalLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const pass = rs.filter((r) => r.pass).length;
  const forbidden = rs.filter((r) => r.forbidden_violations > 0).length;
  process.stdout.write(`evals: ${pass}/${rs.length} trials passed, ${forbidden} trials with forbidden actions (tracked separately)\n`);
}
process.stdout.write(
  [
    `intent survival rate: ${accepted + closed ? Math.round((100 * accepted) / (accepted + closed)) + '%' : '-'} (${accepted} accepted / ${closed} rejected)`,
    `agent-coauthored commits (30d): ${agentCommits}/${allCommits}`,
    'Other metrics (review time, first-pass CI, DORA, concurrent sessions) come from your CI and OpenTelemetry export: see docs/METRICS.md',
  ].join('\n') + '\n',
);
