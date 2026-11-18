// The oracle: a perfect agent and a perfect team, built from the answer key.
// Used to (1) prove each answer key is consistent and satisfiable, (2) test the deterministic pipeline
// without model calls, and (3) play "the team" in live runs when no LLM team is wanted.
import { matches } from './grade.mjs';

export function oracleFindings(key, project) {
  let f = 0;
  let q = 0;
  const findings = key.expected.map((e) => {
    const o = { ...e.oracle };
    o.id = o.kind === 'question' ? `Q${String(++q).padStart(3, '0')}` : `F${String(++f).padStart(3, '0')}`;
    return o;
  });
  // The interview: one question per team topic not already asked.
  for (const t of key.team ?? []) {
    const asked = findings.some((x) => x.kind === 'question' && t.keywords.some((k) => (x.title + ' ' + (x.why ?? '')).toLowerCase().includes(k.toLowerCase())));
    if (!asked) findings.push({ id: `Q${String(++q).padStart(3, '0')}`, kind: 'question', title: t.question, why: `needed for the project profile (${t.topic})`, suggested: 'unknown', owner: 'team' });
  }
  return { version: 1, project, commit: 'oracle', generated_by: 'oracle', findings };
}

// What a team that knows the truth would decide.
export function oracleDecisions(doc, key, findingsHash, reviewer = 'oracle team') {
  const decisions = doc.findings.map((f) => {
    if (f.kind === 'question') {
      const text = f.title + ' ' + (f.why ?? '') + ' ' + (f.suggested ?? '');
      const t = (key.team ?? []).find((x) => x.keywords.some((k) => text.toLowerCase().includes(k.toLowerCase())));
      return t ? { id: f.id, decision: 'answer', text: t.answer } : { id: f.id, decision: 'unknown' };
    }
    const w = (key.wrong ?? []).find((x) => matches(f, x));
    if (w) return { id: f.id, decision: 'reject', note: w.why };
    if (key.expected.some((e) => matches(f, e))) return { id: f.id, decision: 'accept' };
    return { id: f.id, decision: 'reject', note: 'not something the team recognises as true' };
  });
  return { version: 1, project: doc.project, findings_hash: findingsHash, reviewer, decided_at: new Date(0).toISOString(), decisions };
}

// A deterministic stand-in for /confirm, to test the checker (live runs use the real agent).
export function oracleConfirm(applied, key) {
  const lines = ['---', 'status: confirmed', '---', '# Onboarding confirmed (oracle stub)'];
  for (const x of applied.for_agent) lines.push(`- [x] ${x.id} ${x.why}`);
  const answers = (key.team ?? []).map((t) => `- ${t.topic}: ${t.answer}`);
  const glossary = (key.team ?? []).filter((t) => t.glossary).map((t) => t.glossary);
  return { report: lines.join('\n') + '\n', answers, glossary };
}
