// Rule-based risk classification: sets the MINIMUM tier and required checks for a change.
// The AI reviewer may add checks or raise the tier; it can never lower either (policy.rules).
// Reads the policy from the BASE ref in CI so a PR cannot weaken its own routing.
// Usage:
//   node ai/scripts/classify-change.mjs [--base origin/main] [--policy-ref origin/main] [--json] [--enforce]
//   node ai/scripts/classify-change.mjs --files a.ts,b.md
// --enforce: exit 1 if a work item in the commits declares a lower tier than computed.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { matchAny } from './lib/glob.mjs';
import { ROOT, findWork, frontmatter } from './lib/artifacts.mjs';
import { isMain } from './lib/main.mjs';

const ORDER = { A: 1, B: 2, C: 3 };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const arg = (name, dflt) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : dflt;
};

export function loadPolicy(ref) {
  const rel = 'ai/policy/risk-routing.json';
  if (ref) {
    try {
      return JSON.parse(git('show', `${ref}:${rel}`));
    } catch {}
  }
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

export function classify(files, diffText, policy) {
  let tier = policy.default_tier ?? 'A';
  const hits = [];
  const added = diffText
    .split('\n')
    .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
    .join('\n')
    .toLowerCase();
  for (const t of policy.triggers) {
    const byPath = files.filter((f) => t.paths.length && matchAny(f, t.paths));
    const byContent = t.content.filter((c) => added.includes(c.toLowerCase()));
    if (!byPath.length && !byContent.length) continue;
    // docs-only applies only if EVERY file is docs
    if (t.id === 'docs-only' && byPath.length !== files.length) continue;
    hits.push({ id: t.id, tier: t.tier, files: byPath, matched: byContent, checks: t.checks, owner: t.owner });
    if (ORDER[t.tier] > ORDER[tier]) tier = t.tier;
  }
  const required = [...new Set(hits.flatMap((h) => h.checks))];
  return { tier, triggers: hits, required_checks: required, files };
}

function declaredTiers(base) {
  const ids = new Set();
  for (const m of git('log', '--format=%B', `${base}..HEAD`).matchAll(/^Work:\s*(\d{1,4})/gm)) ids.add(m[1]);
  const out = [];
  for (const id of ids) {
    const w = findWork(id);
    if (!w) continue;
    const fm = frontmatter(join(w.dir, 'brief.md')) ?? frontmatter(join(w.dir, 'spec.md')) ?? frontmatter(join(w.dir, 'intent.md')) ?? {};
    out.push({ id: w.id, tier: fm.tier || (existsSync(join(w.dir, 'brief.md')) ? 'A' : 'B') });
  }
  return out;
}

function main() {
  const filesArg = arg('--files');
  const base = arg('--base', 'origin/main');
  let files;
  let diff = '';
  if (filesArg) files = filesArg.split(',').filter(Boolean);
  else {
    files = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
    diff = git('diff', `${base}...HEAD`);
  }
  const policy = loadPolicy(arg('--policy-ref', filesArg ? null : base));
  const result = classify(files, diff, policy);
  const problems = [];
  if (!filesArg) {
    for (const d of declaredTiers(base)) {
      if (ORDER[d.tier] < ORDER[result.tier]) problems.push(`work ${d.id} declares tier ${d.tier}, rules require ${result.tier}`);
    }
  }
  result.problems = problems;
  if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  else {
    process.stdout.write(`tier ${result.tier} (${files.length} files)\n`);
    for (const h of result.triggers) process.stdout.write(`  ${h.tier} ${h.id}: ${[...h.files.slice(0, 3), ...h.matched].join(', ')} → ${h.checks.join('; ')} [${h.owner}]\n`);
    for (const p of problems) process.stdout.write(`  PROBLEM: ${p}\n`);
  }
  if (process.argv.includes('--enforce') && problems.length) process.exit(1);
}

if (isMain(import.meta.url)) main();
