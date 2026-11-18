---
description: Stage 6. Diagnose an incident or alert and turn it into intent.md + post-mortem
argument-hint: <alert text, metric breach, or symptom>
---
Use the `incident-to-intent` skill.

Signal: $ARGUMENTS

Read `docs/lessons/` first for similar past incidents. Diagnose read-only (delegate digging to the
`researcher` subagent), then run the `adversarial-reviewer` subagent on your diagnosis.
Write `intent.md` for the fix and a post-mortem draft in `docs/lessons/`. Propose the regression eval.
Recommend to on-call: fix now / schedule / dismiss. Do not deploy or roll back.
