---
description: Finish onboarding after the team's review. Apply corrections, answers and prose; add invariant tests; write the confirm report
---
Use the `project-onboarding` skill. Run `make -f ai/ai.mk ai-onboard-status` first: it must say `applied`. If it says
`scanned` or `reviewed`, stop and tell the human which step is theirs (review page, import, apply).

Read `onboarding/applied.json` and `onboarding/findings.json`. Then, for each item in `for_agent`:
- **answer** (question): put the fact where it belongs: PROJECT-PROFILE.md, GLOSSARY.md (term + example +
  counterexample), an ADR, or AGENTS.md. Remove the matching `TODO(profile)`.
- **correction**: apply what the team wrote, not your original finding. If it targets a guardrail (stack.mk,
  policy), write it as a new finding in a follow-up `findings.json` round instead of editing.
- **prose** (profile_fact, architecture, instruction_merge): write it into PROJECT-PROFILE.md / AGENTS.md (keep
  AGENTS.md under ~100 lines; old instruction files become a one-line pointer to AGENTS.md).
- For each applied **invariant**, add or name a test that would fail if the rule broke.
- `unknown` items, and any `TODO(profile)` nobody answered: replace with `UNKNOWN(owner: <name>, asked: <Q id>)`.
  `make -f ai/ai.mk ai-onboard-check` fails while any bare `TODO(profile)` remains.

Write `onboarding/confirm-report.md`:
```
---
status: confirmed
---
# Onboarding confirmed
- [x] Q001 answer → GLOSSARY.md "Cancelled"
- [x] F007 correction → AGENTS.md Architecture
Unknown (owners): ...
Not done and why: ...
```
Every `for_agent` id must appear as `- [x] <id>`. Set `status: confirmed` only if all are done. Then run
`make -f ai/ai.mk ai-onboard-check` and `make -f ai/ai.mk ai-doctor` and show both outputs. Commit with `Work: chore`.
