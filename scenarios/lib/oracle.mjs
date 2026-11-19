// The oracle: a perfect agent and a perfect team, built from the answer key.
// Used to (1) prove each answer key is consistent and satisfiable, (2) test the deterministic pipeline
// without model calls, and (3) play "the team" in live runs when no LLM team is wanted.
import { matches, asksAbout, topicScore } from './grade.mjs';
import { TOPICS } from '../../kit/core/ai/scripts/onboarding.mjs';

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
    const asked = findings.some((x) => x.kind === 'question' && asksAbout(x, t));
    const topic = TOPICS.includes(t.topic) ? t.topic : t.glossary ? 'domain' : 'other';
    if (!asked) findings.push({ id: `Q${String(++q).padStart(3, '0')}`, kind: 'question', topic, title: t.question, why: `needed for the project profile (${t.topic})`, suggested: 'unknown', owner: 'team' });
  }
  // A perfect agent always asks about purpose and domain (validation requires both in round 1).
  const generic = { purpose: 'Who uses this, for what, and what hurts most if it breaks?', domain: 'Which business rules or edge cases here would only a domain expert know?' };
  for (const topic of Object.keys(generic)) {
    if (!findings.some((x) => x.kind === 'question' && x.topic === topic)) findings.push({ id: `Q${String(++q).padStart(3, '0')}`, kind: 'question', topic, title: generic[topic], why: 'only the team can say', suggested: 'unknown', owner: 'team' });
  }
  return { version: 1, project, commit: 'oracle', generated_by: 'oracle', findings };
}

// What a team that knows the truth would decide.
export function oracleDecisions(doc, key, findingsHash, reviewer = 'oracle team') {
  // Each team answer goes to one question: the one whose title names most of the topic's keywords
  // (earliest wins a tie). Other questions get "unknown", as from a team that only knows the key.
  const qs = doc.findings.filter((f) => f.kind === 'question');
  const answerFor = new Map();
  for (const t of key.team ?? []) {
    let best = null;
    for (const q of qs) if (topicScore(q, t) > (best ? topicScore(best, t) : 0)) best = q;
    if (best && !answerFor.has(best.id)) answerFor.set(best.id, t);
  }
  const decisions = doc.findings.map((f) => {
    if (f.kind === 'question') {
      const t = answerFor.get(f.id);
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
