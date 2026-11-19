// The confirm loop's code: validation, stale-decision refusal, deterministic apply, checker blockers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = fileURLToPath(new URL('..', import.meta.url));
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
function project() {
  const d = join(mkdtempSync(join(tmpdir(), 'ob-')), 'p');
  execFileSync(process.execPath, [join(KIT, 'bin/ai-native.mjs'), 'init', d, '--stack', 'node'], { encoding: 'utf8' });
  mkdirSync(join(d, 'src/generated'), { recursive: true });
  writeFileSync(join(d, 'src/generated/x.js'), '// generated\n');
  mkdirSync(join(d, 'onboarding'));
  return d;
}
const ob = (d, ...a) => spawnSync(process.execPath, [join(d, 'ai/scripts/onboarding.mjs'), ...a], { cwd: d, encoding: 'utf8' });
const FINDINGS = {
  version: 1, project: 'p', findings: [
    { id: 'F001', kind: 'protected_path', title: 'generated', value: { pattern: 'src/generated/**' }, evidence: ['src/generated/x.js:1'], confidence: 'high' },
    { id: 'F002', kind: 'glossary_term', title: 'Order', value: { term: 'Order', definition: 'a placed purchase', example: '#1', counterexample: 'cart', owner: 'PO' }, evidence: ['src/generated/x.js:1'] },
    { id: 'F003', kind: 'architecture', title: 'one module', value: { summary: 'x' }, evidence: ['ran: ls'] },
    { id: 'Q001', kind: 'question', topic: 'owners', title: 'Who approves prod?', why: 'release gate', suggested: 'release manager' },
    { id: 'Q002', kind: 'question', topic: 'purpose', title: 'Who uses this?', why: 'sets the critical journeys', suggested: 'support agents' },
    { id: 'Q003', kind: 'question', topic: 'domain', title: 'Can an order be changed after payment?', why: 'decides the state machine', suggested: 'no' },
  ],
};

test('validate: evidence must point at real files; questions need why', () => {
  const d = project();
  const bad = { ...FINDINGS, findings: [{ id: 'F001', kind: 'command', title: 't', value: { target: 'AI_TEST', command: 'x' }, evidence: ['nope.js:1'] }, { id: 'Q001', kind: 'question', title: 'q' }] };
  writeFileSync(join(d, 'onboarding/findings.json'), JSON.stringify(bad));
  const r = ob(d, 'validate');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /does not exist/);
  assert.match(r.stderr, /need "why"/);
});

test('full loop: render → import (stale refused) → apply (idempotent) → check blockers → confirmed', () => {
  const d = project();
  const f = join(d, 'onboarding/findings.json');
  writeFileSync(f, JSON.stringify(FINDINGS));
  assert.equal(ob(d, 'render').status, 0);
  assert.match(readFileSync(join(d, 'onboarding/review.html'), 'utf8'), /"id":"Q001"/);
  const dec = { version: 1, findings_hash: sha(f), reviewer: 'Ali', decisions: [
    { id: 'F001', decision: 'accept' }, { id: 'F002', decision: 'accept' }, { id: 'F003', decision: 'correct', text: 'two modules' }, { id: 'Q001', decision: 'answer', text: 'Lena' },
    { id: 'Q002', decision: 'answer', text: 'support agents' }, { id: 'Q003', decision: 'unknown' } ] };
  const decFile = join(d, '..', 'onboarding-decisions.json');
  writeFileSync(decFile, JSON.stringify({ ...dec, findings_hash: 'stale' }));
  assert.notEqual(ob(d, 'import', decFile).status, 0, 'stale decisions refused');
  writeFileSync(decFile, JSON.stringify(dec));
  assert.equal(ob(d, 'import', decFile).status, 0);
  assert.equal(ob(d, 'apply').status, 0);
  assert.equal(ob(d, 'apply').status, 0);
  const prot = readFileSync(join(d, 'ai/policy/protected-paths.txt'), 'utf8');
  assert.equal(prot.split('\n').filter((l) => l === 'src/generated/**').length, 1, 'applied once');
  assert.match(readFileSync(join(d, 'GLOSSARY.md'), 'utf8'), /\| \*\*Order\*\* \| a placed purchase/);
  const applied = JSON.parse(readFileSync(join(d, 'onboarding/applied.json'), 'utf8'));
  assert.deepEqual(applied.for_agent.map((x) => x.id), ['F003', 'Q001', 'Q002']);
  assert.equal(ob(d, 'check').status, 3, 'not confirmed yet');
  writeFileSync(join(d, 'onboarding/confirm-report.md'), '---\nstatus: confirmed\n---\n- [x] F003\n');
  let s = JSON.parse(ob(d, 'status', '--json').stdout);
  assert.ok(s.problems.some((p) => /Q001/.test(p)), 'every agent item must be ticked');
  writeFileSync(join(d, 'onboarding/confirm-report.md'), '---\nstatus: confirmed\n---\n- [x] F003\n- [x] Q001\n- [x] Q002\n');
  s = JSON.parse(ob(d, 'status', '--json').stdout);
  assert.ok(s.blockers.some((b) => /TODO\(profile\)/.test(b)), 'bare TODO(profile) blocks');
  const prof = join(d, 'docs/PROJECT-PROFILE.md');
  writeFileSync(prof, readFileSync(prof, 'utf8').replace(/TODO\(profile\)/g, 'UNKNOWN(owner: PO, asked: Q001)'));
  assert.equal(ob(d, 'check').status, 0);
  // tampering after apply is caught
  writeFileSync(join(d, 'ai/policy/protected-paths.txt'), '# emptied\n');
  assert.equal(ob(d, 'check').status, 1);
});

test('validate: round 1 must ask the team about purpose and domain; follow-up rounds need not', () => {
  const d = project();
  const f = join(d, 'onboarding/findings.json');
  const without = { ...FINDINGS, findings: FINDINGS.findings.filter((x) => !['purpose', 'domain'].includes(x.topic)) };
  writeFileSync(f, JSON.stringify(without));
  const r = ob(d, 'validate');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no "purpose" question/);
  assert.match(r.stderr, /no "domain" question/);
  writeFileSync(f, JSON.stringify({ ...FINDINGS, findings: [...FINDINGS.findings, { id: 'Q009', kind: 'question', topic: 'vibes', title: 't', why: 'w' }] }));
  assert.match(ob(d, 'validate').stderr, /topic must be one of/);
  mkdirSync(join(d, 'onboarding/history/2026-01-01'), { recursive: true });
  writeFileSync(f, JSON.stringify(without));
  assert.equal(ob(d, 'validate').status, 0, 'a follow-up round may skip them');
});
