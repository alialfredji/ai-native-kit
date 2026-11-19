// Validates an AI review report before anything consumes it. Fails closed:
// invalid JSON, wrong commit, missing fields, unknown severity, incomplete status,
// or required checks missing from the report => exit 1. Schema validity is not truth.
// Usage: node ai/scripts/validate-review.mjs <report.json> --commit <sha> [--required a,b]
import { readFileSync } from 'node:fs';
import { isMain } from './lib/main.mjs';

const SEVERITIES = ['important', 'nit', 'question'];
const STATUSES = ['complete', 'incomplete', 'needs_context'];

export function validateReport(report, { commit, required = [] } = {}) {
  const errs = [];
  if (!report || typeof report !== 'object') return ['report is not an object'];
  if (!/^[0-9a-f]{7,40}$/.test(report.reviewed_commit ?? '')) errs.push('reviewed_commit missing or not a sha');
  if (commit && report.reviewed_commit && !commit.startsWith(report.reviewed_commit) && !report.reviewed_commit.startsWith(commit))
    errs.push(`reviewed_commit ${report.reviewed_commit} does not match candidate ${commit}: re-review required`);
  if (!STATUSES.includes(report.status)) errs.push(`status must be one of ${STATUSES.join('|')}`);
  if (report.status !== 'complete') errs.push(`review status is "${report.status}": incomplete never counts as a pass`);
  if (!['A', 'B', 'C'].includes(report.tier)) errs.push('tier must be A|B|C');
  if (!Array.isArray(report.findings)) errs.push('findings must be an array (empty is fine)');
  for (const [i, f] of (report.findings ?? []).entries()) {
    for (const k of ['location', 'trigger', 'impact', 'evidence', 'severity']) if (!f?.[k]) errs.push(`finding ${i}: missing ${k}`);
    if (f?.severity && !SEVERITIES.includes(f.severity)) errs.push(`finding ${i}: severity ${f.severity} not in ${SEVERITIES.join('|')}`);
  }
  const checks = new Set(report.required_checks ?? []);
  for (const r of required) if (!checks.has(r)) errs.push(`required check "${r}" missing: AI may add checks, never drop them`);
  return errs;
}

function main() {
  const [file] = process.argv.slice(2);
  const at = (n) => (process.argv.indexOf(n) > -1 ? process.argv[process.argv.indexOf(n) + 1] : undefined);
  let report;
  try {
    report = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    process.stderr.write(`review report unreadable (${e.message}): treated as FAILED\n`);
    process.exit(1);
  }
  const errs = validateReport(report, { commit: at('--commit'), required: (at('--required') ?? '').split(',').filter(Boolean) });
  if (errs.length) {
    process.stderr.write(`review report INVALID\n${errs.map((e) => '  - ' + e).join('\n')}\n`);
    process.exit(1);
  }
  const imp = report.findings.filter((f) => f.severity === 'important').length;
  process.stdout.write(`review ok: tier ${report.tier}, Important=${imp}, findings=${report.findings.length}\n`);
  process.exit(imp ? 2 : 0);
}

if (isMain(import.meta.url)) main();
