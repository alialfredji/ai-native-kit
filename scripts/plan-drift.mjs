// Enforces: "If implementation departs from plan.md, update plan.md in the same commit."
// - Commits touching src/ or test/ must carry a `Work: NNNN` trailer (or `Work: chore` for trivial upkeep).
// - Every changed src/test file must be listed in that work item's plan.md, unless plan.md is in the same commit.
// Usage:
//   node scripts/plan-drift.mjs --msg .git/COMMIT_EDITMSG      (commit-msg hook, staged files)
//   node scripts/plan-drift.mjs --range origin/main..HEAD      (CI, every commit in the PR)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, findWork, plannedFiles, matchesPlanned } from './lib/artifacts.mjs';

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
const CODE = /^(src|test)\//;

export function check(files, message) {
  const code = files.filter((f) => CODE.test(f) && !f.startsWith('src/generated/'));
  if (!code.length) return [];
  const trailer = message.match(/^Work:\s*(\S+)/m)?.[1];
  if (!trailer) return [`code changed but commit has no "Work: NNNN" trailer (use "Work: chore" for trivial upkeep)`];
  if (trailer === 'chore') return [];
  const work = findWork(trailer);
  if (!work) return [`Work: ${trailer} does not match any intent/NNNN-* folder`];
  const planRel = relative(ROOT, join(work.dir, 'plan.md'));
  let planned;
  try {
    planned = plannedFiles(join(work.dir, 'plan.md'));
  } catch {
    return [`${planRel} missing: no code before an approved plan (CLAUDE.md)`];
  }
  if (files.includes(planRel)) return []; // plan updated in the same commit
  const off = code.filter((f) => !matchesPlanned(f, planned));
  return off.length
    ? [`files not in ${planRel} "Files to change": ${off.join(', ')}. Update plan.md (Deviations log) in this commit.`]
    : [];
}

function main() {
  const [mode, arg] = process.argv.slice(2);
  let problems = [];
  if (mode === '--msg') {
    const files = git('diff', '--cached', '--name-only').split('\n').filter(Boolean);
    problems = check(files, readFileSync(arg, 'utf8'));
  } else if (mode === '--range') {
    for (const sha of git('rev-list', '--no-merges', arg).split('\n').filter(Boolean)) {
      const files = git('show', '--name-only', '--format=', sha).split('\n').filter(Boolean);
      problems.push(...check(files, git('log', '-1', '--format=%B', sha)).map((p) => `${sha.slice(0, 8)}: ${p}`));
    }
  } else {
    process.stderr.write('usage: plan-drift.mjs --msg <file> | --range <a..b>\n');
    process.exit(1);
  }
  if (problems.length) {
    process.stderr.write(`plan-drift FAILED\n${problems.map((p) => '  - ' + p).join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write('plan-drift ok\n');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
