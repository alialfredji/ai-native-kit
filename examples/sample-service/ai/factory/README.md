# ai/factory: the first unattended factory (optional)

Turns ONE eligible **tier A** task into a **draft PR with evidence**, or a structured refusal.
Production deployment is a separate decision. Enable only after the supervised loop works reliably.

```
RECEIVED → ELIGIBLE → RUNNING → VERIFYING → REVIEWING → READY_FOR_HUMAN (draft PR)
     ↘ NEEDS_CLARIFICATION            ↘ REPAIRING (max 2) ↗        ↘ FAILED | ESCALATED
```

| Who | Owns |
|---|---|
| Controller (`controller.mjs`) | job record, state transitions, budget, timeout, stop switch, eligibility, checks |
| Builder agent | one task in an isolated worktree. No budget, no checks, no publish token |
| Verifier | runs trusted checks on the exact candidate |
| Reviewer | fresh-context review; invalid/incomplete report fails closed |
| Publisher | opens one draft PR; never executes candidate code |
| Human | reviews and merges; deployment stays the team's existing process |

## Limits (`policy.json`, a guardrail)
1 job at a time · 20 min wall clock · max 2 repairs · $5/job, $25/day reserved before start ·
tier A only · excluded: guardrails, agent config, auth, migrations, secrets.

## Run
```bash
make ai-factory-test                                  # failure drills (fake agents, no cost)
node ai/factory/controller.mjs run --task task.json   # real run (claude + gh), operator present
node ai/factory/controller.mjs status
node ai/factory/controller.mjs stop                   # stop switch: no new jobs, running jobs end at next step
```
CI: `.github/workflows/factory.yml` (manual dispatch with an issue number; build and publish are separate jobs).

## Drills (all in `controller.test.mjs`)
duplicate trigger · stop switch · tier C refused · vague task → clarification · guardrail edit → escalated ·
repair cap · incomplete review fails closed · task edited mid-run · timeout · daily budget · illegal transition.

## Before widening
Three clean repeat runs of the same low-risk task class, all drills passing, every result reviewed by a person.
Track accepted-result rate, human minutes and cost **per accepted change** (failures included): `make ai-metrics`.
