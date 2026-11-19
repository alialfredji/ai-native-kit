// Onboarding confirm loop: agent proposes, team decides, code applies, agent finishes prose, code checks.
//
//   scanned    onboarding/findings.json      written by the agent (/onboard or /bootstrap)
//   reviewed   onboarding/decisions.json     exported by the team from onboarding/review.html
//   applied    onboarding/applied.json       written by `make ai-onboard-apply` (a HUMAN runs it)
//   confirmed  onboarding/confirm-report.md  written by the agent (/confirm), checked by `check`
//
// Usage: node ai/scripts/onboarding.mjs <status|validate|render|import|apply|check> [--json] [--dry-run] [file]
// Exit codes: 0 ok · 1 invalid/inconsistent · 3 not finished yet (status/check only)
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { ROOT } from './lib/artifacts.mjs';
import { isMain } from './lib/main.mjs';

const DIR = join(ROOT, 'onboarding');
export const FILES = {
  findings: join(DIR, 'findings.json'),
  decisions: join(DIR, 'decisions.json'),
  applied: join(DIR, 'applied.json'),
  report: join(DIR, 'confirm-report.md'),
  review: join(DIR, 'review.html'),
};
const KINDS = ['command', 'broken_command', 'protected_path', 'boundary_rule', 'routing_trigger', 'glossary_term', 'invariant', 'profile_fact', 'architecture', 'hotspot', 'risk', 'instruction_merge', 'question'];
// Applied by code (structured, policy-shaped). Everything else goes to the agent or is informational.
export const DETERMINISTIC = ['command', 'protected_path', 'boundary_rule', 'routing_trigger', 'glossary_term', 'invariant'];
export const INFORMATIONAL = ['broken_command', 'hotspot', 'risk'];
// Question topics. Round 1 must always ask about purpose and domain: the code and README cannot give the
// team's context and domain expertise, only people can. Confirm them even when the README seems to say it.
export const TOPICS = ['purpose', 'domain', 'journeys', 'never', 'data', 'boundaries', 'owners', 'environments', 'load', 'downtime', 'other'];
export const REQUIRED_TOPICS = {
  purpose: 'who uses it, for what, and what hurts if it breaks',
  domain: 'rules, edge cases and word meanings only domain experts know',
};
const STACK_VARS = ['AI_BUILD', 'AI_TEST', 'AI_ITEST', 'AI_LINT', 'AI_E2E', 'AI_POLICY_EXTRA', 'AI_CHECK_FILE'];

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
export const hashFile = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

// ---------- validate ----------
export function validateFindings(doc, root = ROOT) {
  const errs = [];
  if (doc?.version !== 1) errs.push('version must be 1');
  if (!Array.isArray(doc?.findings)) return [...errs, 'findings must be an array'];
  const ids = new Set();
  for (const f of doc.findings) {
    const at = f.id ?? '(no id)';
    if (!/^[A-Z][0-9]{3}$/.test(f.id ?? '')) errs.push(`${at}: id must look like F001 or Q001`);
    if (ids.has(f.id)) errs.push(`${at}: duplicate id`);
    ids.add(f.id);
    if (!KINDS.includes(f.kind)) errs.push(`${at}: unknown kind "${f.kind}"`);
    if (!f.title) errs.push(`${at}: title required`);
    if (f.kind === 'question') {
      if (!f.why) errs.push(`${at}: questions need "why" (why the answer matters)`);
      if (f.topic !== undefined && !TOPICS.includes(f.topic)) errs.push(`${at}: topic must be one of ${TOPICS.join(', ')}`);
      continue;
    }
    if (!Array.isArray(f.evidence) || !f.evidence.length) {
      errs.push(`${at}: evidence required (path:line, "ran: ...", or "git: ...")`);
      continue;
    }
    for (const e of f.evidence) {
      if (/^(ran|git):\s/.test(e)) continue;
      const path = e.split(/[:#\s]/)[0];
      if (!path || !existsSync(join(root, path))) errs.push(`${at}: evidence "${e}" points to a file that does not exist`);
    }
    const v = f.value ?? {};
    const need = {
      command: ['target', 'command'],
      protected_path: ['pattern'],
      boundary_rule: ['from', 'to', 'why'],
      routing_trigger: ['id', 'tier'],
      glossary_term: ['term', 'definition'],
      invariant: ['rule'],
    }[f.kind];
    for (const k of need ?? []) if (!v[k]) errs.push(`${at}: value.${k} required for ${f.kind}`);
    if (f.kind === 'command' && v.target && !STACK_VARS.includes(v.target)) errs.push(`${at}: value.target must be one of ${STACK_VARS.join(', ')}`);
    if (f.kind === 'routing_trigger' && v.tier && !['A', 'B', 'C'].includes(v.tier)) errs.push(`${at}: tier must be A|B|C`);
  }
  // Follow-up rounds (an earlier round sits in onboarding/history/) may skip these: they were asked already.
  const hist = join(root, 'onboarding/history');
  const firstRound = !existsSync(hist) || !readdirSync(hist).length;
  if (firstRound) {
    for (const [topic, what] of Object.entries(REQUIRED_TOPICS)) {
      if (!doc.findings.some((f) => f.kind === 'question' && f.topic === topic)) {
        errs.push(`no "${topic}" question: always ask the team (${what}). Add a question with "topic": "${topic}"; if the README or code suggests an answer, put it in "suggested" for the team to confirm`);
      }
    }
  }
  return errs;
}

export function validateDecisions(dec, findings, findingsHash) {
  const errs = [];
  if (dec?.version !== 1) errs.push('version must be 1');
  if (!dec?.reviewer?.trim()) errs.push('reviewer name required');
  if (findingsHash && dec?.findings_hash !== findingsHash) errs.push('decisions were made on a different findings.json (stale): re-render review.html and review again');
  const byId = new Map(findings.findings.map((f) => [f.id, f]));
  for (const d of dec?.decisions ?? []) {
    const f = byId.get(d.id);
    if (!f) errs.push(`${d.id}: not in findings.json`);
    else if (f.kind === 'question' && !['answer', 'unknown'].includes(d.decision)) errs.push(`${d.id}: question needs answer|unknown`);
    else if (f.kind !== 'question' && !['accept', 'reject', 'correct'].includes(d.decision)) errs.push(`${d.id}: needs accept|reject|correct`);
    if (['correct', 'answer'].includes(d.decision) && !d.text?.trim()) errs.push(`${d.id}: ${d.decision} needs text`);
  }
  return errs;
}

// ---------- render ----------
export function render() {
  const doc = readJson(FILES.findings);
  const errs = validateFindings(doc);
  if (errs.length) throw new Error('findings.json invalid:\n' + errs.map((e) => '  - ' + e).join('\n'));
  const tpl = readFileSync(join(ROOT, 'ai/templates/review.html'), 'utf8');
  const payload = { ...doc, findings_hash: hashFile(FILES.findings) };
  const json = JSON.stringify(payload).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
  let html = tpl.replace('/*__FINDINGS__*/null', json).replaceAll('{{PROJECT}}', String(doc.project).replace(/[<>&"]/g, ''));
  // Brownfield installs without the kit Makefile call targets through ai/ai.mk.
  let cfg = {};
  try { cfg = readJson(join(ROOT, 'ai/config.json')); } catch {}
  if (String(cfg.verify_cmd ?? '').includes('-f ai/ai.mk')) html = html.replaceAll('make ai-', 'make -f ai/ai.mk ai-');
  writeFileSync(FILES.review, html);
  return { file: FILES.review, findings: doc.findings.length };
}

// ---------- import (human: copy the exported file from Downloads) ----------
export function importDecisions(src) {
  let file = src;
  if (!file) {
    const dl = join(homedir(), 'Downloads');
    const cands = existsSync(dl) ? readdirSync(dl).filter((n) => /^onboarding-decisions.*\.json$/.test(n)).map((n) => join(dl, n)) : [];
    if (!cands.length) throw new Error('no onboarding-decisions*.json in ~/Downloads; pass the file path');
    file = cands.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  }
  const dec = readJson(file);
  const errs = validateDecisions(dec, readJson(FILES.findings), hashFile(FILES.findings));
  if (errs.length) throw new Error('decisions invalid:\n' + errs.map((e) => '  - ' + e).join('\n'));
  writeFileSync(FILES.decisions, JSON.stringify(dec, null, 2) + '\n');
  return { from: file, decisions: dec.decisions.length };
}

// ---------- apply (deterministic; a human runs it because it edits policy) ----------
function upsertLine(file, line, { after } = {}) {
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (text.split('\n').some((l) => l.trim() === line.trim())) return false;
  if (after && text.includes(after)) {
    const i = text.indexOf(after) + after.length;
    writeFileSync(file, text.slice(0, i) + '\n' + line + text.slice(i));
  } else writeFileSync(file, text.replace(/\n*$/, '\n') + line + '\n');
  return true;
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function applyFinding(f, root = ROOT) {
  const v = f.value ?? {};
  switch (f.kind) {
    case 'command': {
      const file = join(root, 'ai/stack.mk');
      upsertLine(file, '# --- applied from onboarding (reviewed by the team) ---');
      upsertLine(file, `${v.target} = ${v.command}  # ${f.id}`);
      return 'ai/stack.mk';
    }
    case 'protected_path':
      upsertLine(join(root, 'ai/policy/protected-paths.txt'), v.pattern);
      return 'ai/policy/protected-paths.txt';
    case 'boundary_rule': {
      const file = join(root, 'ai/policy/boundaries.json');
      const b = readJson(file);
      if (!b.rules.some((r) => r.from === v.from && r.to === v.to)) b.rules.push({ from: v.from, to: v.to, why: v.why });
      writeFileSync(file, JSON.stringify(b, null, 2) + '\n');
      return 'ai/policy/boundaries.json';
    }
    case 'routing_trigger': {
      const file = join(root, 'ai/policy/risk-routing.json');
      const r = readJson(file);
      if (!r.triggers.some((t) => t.id === v.id))
        r.triggers.push({ id: v.id, tier: v.tier, paths: v.paths ?? [], content: v.content ?? [], checks: v.checks ?? [], owner: v.owner ?? 'TODO' });
      writeFileSync(file, JSON.stringify(r, null, 2) + '\n');
      return 'ai/policy/risk-routing.json';
    }
    case 'glossary_term': {
      const file = join(root, 'GLOSSARY.md');
      const text = readFileSync(file, 'utf8');
      if (new RegExp(`\\|\\s*\\*\\*${v.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*\\*\\s*\\|`, 'i').test(text)) return 'GLOSSARY.md';
      const row = `| **${cell(v.term)}** | ${cell(v.definition)} | ${cell(v.example)} | ${cell(v.counterexample)} | ${cell(v.owner)} |`;
      const lines = text.split('\n');
      const header = lines.findIndex((l) => l.startsWith('| Term |'));
      let last = header + 1;
      while (lines[last + 1]?.startsWith('|')) last++;
      lines.splice(last + 1, 0, row);
      writeFileSync(file, lines.join('\n'));
      return 'GLOSSARY.md';
    }
    case 'invariant':
      upsertLine(join(root, 'GLOSSARY.md'), `- ${v.rule}${v.test_hint ? ` (test: ${v.test_hint})` : ''}  <!-- ${f.id} -->`, { after: '## Invariants (rules that must hold on every path)' });
      return 'GLOSSARY.md';
  }
  return null;
}

export function isApplied(f, root = ROOT) {
  const v = f.value ?? {};
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');
  switch (f.kind) {
    case 'command': return read('ai/stack.mk').includes(`${v.target} = ${v.command}`);
    case 'protected_path': return read('ai/policy/protected-paths.txt').split('\n').some((l) => l.trim() === v.pattern);
    case 'boundary_rule': return JSON.parse(read('ai/policy/boundaries.json') || '{"rules":[]}').rules.some((r) => r.from === v.from && r.to === v.to);
    case 'routing_trigger': return JSON.parse(read('ai/policy/risk-routing.json') || '{"triggers":[]}').triggers.some((t) => t.id === v.id);
    case 'glossary_term': return read('GLOSSARY.md').toLowerCase().includes(`**${String(v.term).toLowerCase()}**`);
    case 'invariant': return read('GLOSSARY.md').includes(v.rule);
  }
  return true;
}

export function apply({ dryRun = false, root = ROOT } = {}) {
  const findings = readJson(join(root, 'onboarding/findings.json'));
  const dec = readJson(join(root, 'onboarding/decisions.json'));
  const errs = validateDecisions(dec, findings, hashFile(join(root, 'onboarding/findings.json')));
  if (errs.length) throw new Error('decisions invalid:\n' + errs.map((e) => '  - ' + e).join('\n'));
  const byId = new Map(dec.decisions.map((d) => [d.id, d]));
  const out = { decisions_hash: hashFile(join(root, 'onboarding/decisions.json')), applied: [], for_agent: [], informational: [], rejected: [], unknown: [], undecided: [] };
  for (const f of findings.findings) {
    const d = byId.get(f.id);
    if (!d) out.undecided.push(f.id);
    else if (d.decision === 'reject') out.rejected.push(f.id);
    else if (d.decision === 'unknown') out.unknown.push({ id: f.id, owner: f.owner ?? 'TODO' });
    else if (d.decision === 'answer') out.for_agent.push({ id: f.id, kind: f.kind, why: 'answer', text: d.text });
    else if (d.decision === 'correct') out.for_agent.push({ id: f.id, kind: f.kind, why: 'correction', text: d.text });
    else if (DETERMINISTIC.includes(f.kind)) {
      const target = dryRun ? '(dry run)' : applyFinding(f, root);
      out.applied.push({ id: f.id, kind: f.kind, target });
    } else if (INFORMATIONAL.includes(f.kind)) out.informational.push(f.id);
    else out.for_agent.push({ id: f.id, kind: f.kind, why: 'prose' });
  }
  if (!dryRun) writeFileSync(join(root, 'onboarding/applied.json'), JSON.stringify(out, null, 2) + '\n');
  return out;
}

// ---------- status / check ----------
export function status(root = ROOT) {
  const has = (k) => existsSync(join(root, 'onboarding', { findings: 'findings.json', decisions: 'decisions.json', applied: 'applied.json', report: 'confirm-report.md' }[k]));
  const s = { phase: 'not-started', next: 'run /onboard (existing project) or /bootstrap (new project) in Claude Code', problems: [] };
  if (!has('findings')) return s;
  const findings = readJson(join(root, 'onboarding/findings.json'));
  s.findings = findings.findings.length;
  s.phase = 'scanned';
  s.next = 'open onboarding/review.html, decide every card, export, then run: make ai-onboard-import';
  if (!has('decisions')) return s;
  s.phase = 'reviewed';
  s.next = 'a human runs: make ai-onboard-apply';
  const dec = readJson(join(root, 'onboarding/decisions.json'));
  s.problems.push(...validateDecisions(dec, findings, hashFile(join(root, 'onboarding/findings.json'))));
  if (!has('applied')) return s;
  const applied = readJson(join(root, 'onboarding/applied.json'));
  if (applied.decisions_hash !== hashFile(join(root, 'onboarding/decisions.json'))) s.problems.push('decisions.json changed after apply: run make ai-onboard-apply again');
  const byId = new Map(findings.findings.map((f) => [f.id, f]));
  for (const a of applied.applied) if (!isApplied(byId.get(a.id), root)) s.problems.push(`${a.id} was applied to ${a.target} but is no longer there`);
  s.phase = 'applied';
  s.for_agent = applied.for_agent.length;
  s.undecided = applied.undecided.length;
  s.unknown = applied.unknown.length;
  s.next = 'in Claude Code run /confirm (applies corrections, answers and prose; writes onboarding/confirm-report.md)';
  if (!has('report')) return s;
  const report = readFileSync(join(root, 'onboarding/confirm-report.md'), 'utf8');
  const missing = applied.for_agent.filter((x) => !new RegExp(`^- \\[x\\] ${x.id}\\b`, 'm').test(report)).map((x) => x.id);
  if (missing.length) s.problems.push(`confirm-report.md does not mark these as done: ${missing.join(', ')}`);
  const profile = existsSync(join(root, 'docs/PROJECT-PROFILE.md')) ? readFileSync(join(root, 'docs/PROJECT-PROFILE.md'), 'utf8') : '';
  s.profile_todos = (profile.match(/TODO\(profile\)/g) ?? []).length;
  s.profile_unknowns = (profile.match(/UNKNOWN\(owner:/g) ?? []).length;
  const blockers = [];
  if (applied.undecided.length) blockers.push(`${applied.undecided.length} finding(s) were never decided by the team: ${applied.undecided.join(', ')}`);
  if (s.profile_todos) blockers.push(`${s.profile_todos} TODO(profile) left in docs/PROJECT-PROFILE.md: fill each, or mark it UNKNOWN(owner: <name>)`);
  if (!/^status:\s*confirmed\s*$/m.test(report)) blockers.push('onboarding/confirm-report.md does not say status: confirmed');
  if (blockers.length || s.problems.length) {
    s.blockers = blockers;
    s.next = 'finish /confirm: ' + (blockers[0] ?? 'fix the problems listed');
    return s;
  }
  s.phase = 'confirmed';
  s.next = s.profile_unknowns ? `done; ${s.profile_unknowns} UNKNOWN item(s) wait on named owners` : 'done';
  return s;
}

// Start a new round (e.g. after a big refactor): keep the old round as history.
export function archive(root = ROOT) {
  const dir = join(root, 'onboarding');
  const dest = join(dir, 'history', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(dest, { recursive: true });
  const moved = [];
  for (const f of ['findings.json', 'decisions.json', 'applied.json', 'confirm-report.md', 'review.html']) {
    if (existsSync(join(dir, f))) {
      renameSync(join(dir, f), join(dest, f));
      moved.push(f);
    }
  }
  return { archived_to: dest, moved };
}

function main() {
  const [cmd, arg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const json = process.argv.includes('--json');
  const print = (o) => process.stdout.write((json ? JSON.stringify(o, null, 2) : Object.entries(o).map(([k, v]) => `${k}: ${Array.isArray(v) ? (v.length ? '\n  - ' + v.map((x) => (typeof x === 'object' ? JSON.stringify(x) : x)).join('\n  - ') : '[]') : v}`).join('\n')) + '\n');
  try {
    if (cmd === 'validate') {
      const errs = validateFindings(readJson(arg ?? FILES.findings));
      if (errs.length) {
        process.stderr.write('findings INVALID\n' + errs.map((e) => '  - ' + e).join('\n') + '\n');
        process.exit(1);
      }
      return process.stdout.write('findings ok\n');
    }
    if (cmd === 'render') return print(render());
    if (cmd === 'import') return print(importDecisions(arg));
    if (cmd === 'apply') return print(apply({ dryRun: process.argv.includes('--dry-run') }));
    if (cmd === 'archive') return print(archive());
    if (cmd === 'status' || cmd === 'check') {
      const s = status();
      print(s);
      if (s.problems.length) process.exit(1);
      if (cmd === 'check' && s.phase !== 'confirmed') process.exit(3);
      return;
    }
  } catch (e) {
    process.stderr.write(e.message + '\n');
    process.exit(1);
  }
  process.stderr.write('usage: onboarding.mjs status|validate [file]|render|import [file]|apply [--dry-run]|check|archive [--json]\n');
  process.exit(1);
}

if (isMain(import.meta.url)) main();
