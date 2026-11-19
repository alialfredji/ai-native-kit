---
name: project-onboarding
description: Use when onboarding an existing codebase or starting a new project with this kit, when writing or updating onboarding/findings.json, when asked what the team must confirm, or when running /onboard, /bootstrap or /confirm.
---

# Project onboarding: propose, team decides, code applies, you finish

You never decide what is true about this project on your own. You **propose** findings with evidence;
the team accepts, rejects or corrects them in `onboarding/review.html`; code applies the structured ones;
you apply corrections, answers and prose with `/confirm`. Status: `make -f ai/ai.mk ai-onboard-status`.

## Write `onboarding/findings.json` (schema: `ai/schemas/findings.schema.json`)
```json
{ "version": 1, "project": "<name>", "commit": "<git rev-parse HEAD>", "generated_by": "claude /onboard",
  "findings": [ { "id": "F001", "kind": "command", "title": "Unit tests run with npm test (12 pass, 4s)",
                  "value": { "target": "AI_TEST", "command": "npm test --silent" },
                  "evidence": ["package.json:7", "ran: npm test --silent → 12 passed in 4.1s"],
                  "confidence": "high", "observed": true, "owner": "tech lead" } ] }
```
- **title**: one plain sentence a product owner can judge. No jargon when avoidable.
- **evidence**: `path:line` that exists, `ran: <cmd> → <result>`, or `git: <fact>`. No evidence, no finding.
- **observed: false** when you inferred it. **confidence** honest: low is fine.
- IDs: `F001..` for findings, `Q001..` for questions. Keep it to what matters: 15-40 items, not 200.

| kind | value | applied by |
|---|---|---|
| command | `target` (AI_BUILD, AI_TEST, AI_ITEST, AI_LINT, AI_E2E, AI_POLICY_EXTRA, AI_CHECK_FILE), `command` | code → `ai/stack.mk` |
| broken_command | `command`, `error` | informational |
| protected_path | `pattern` (`dir/**`), `reason` generated/vendored/frozen | code → `ai/policy/protected-paths.txt` |
| boundary_rule | `from`, `to` (globs), `why`: a rule the code ALREADY obeys | code → `ai/policy/boundaries.json` |
| routing_trigger | `id`, `tier`, `paths`, `content`, `checks`, `owner` | code → `ai/policy/risk-routing.json` |
| glossary_term | `term`, `definition`, `example`, `counterexample`, `owner` | code → GLOSSARY.md |
| invariant | `rule`, `test_hint` | code → GLOSSARY.md (you add the test in /confirm) |
| profile_fact | `field` (purpose, journeys, data, boundaries, load, downtime, owners...), `value` | you → PROJECT-PROFILE.md |
| architecture | `summary` (≤5 lines) | you → AGENTS.md Architecture |
| instruction_merge | `source`, `keep[]`, `drop[]` (old CLAUDE.md, .cursorrules...) | you → AGENTS.md |
| hotspot / risk | `file`/`area`, `why` | informational |
| question | (no value) `topic`, `why`, `suggested`, `owner` | team answers → you apply |

## Questions (the interview, done asynchronously in the review page)
Code shows what the system does. Only people know why, for whom, and what the domain really means.
- **Always ask, every first round** (validation fails without them):
  - `"topic": "purpose"`: who uses it, for what, what hurts most if it breaks.
  - `"topic": "domain"`: the rules, edge cases and word meanings only domain experts know (e.g. "When is an
    order final? Can it be partly refunded?"). One or two good ones beat five vague ones.
  Ask them even when the README seems to answer: put what the README or code says in `suggested` and cite
  it in `why`, so the team confirms or corrects it. Docs go stale; people know.
- Then what else only people know: critical journeys, what must never happen, owners, environments and
  approvals, data sensitivity, acceptable downtime. Set `topic` on each (`journeys`, `never`, `owners`,
  `environments`, `data`, `boundaries`, `load`, `downtime`, `other`).
- Each: `why` it matters (what you'd build differently) + a `suggested` answer they can accept in one click.
- Riskiest first. 5-12 questions. Never ask a technical fact the code already answers (ask people for meaning
  and intent, not for what a grep can tell you).

## Done means
`make -f ai/ai.mk ai-onboard-check` passes: every finding decided, every applied item still in place, every agent item
marked `- [x]` in `onboarding/confirm-report.md`, no bare `TODO(profile)` (fill it or write
`UNKNOWN(owner: <name>, asked: Q00N)`), and `status: confirmed`.

## Never
- Change product code, tests or policy files during onboarding. Never read `.env*`/`secrets/`.
- Write `onboarding/decisions.json` or `applied.json` (the team's record; you are blocked from it).
- Present an inference as an observation.
