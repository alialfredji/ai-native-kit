---
description: Stage 2. Turn an accepted intent.md into spec.md, applying policy skills and flagging concerns
argument-hint: <work id, e.g. 0002>
---
Use the `spec-writer` skill for work item $ARGUMENTS (folder `intent/$ARGUMENTS-*`).

Read intent.md, apply `secure-api-review`, `compliance-gdpr` and `ux-ui-guidelines` where relevant,
write `spec.md` from `ai/templates/spec.md` next to the intent, and flag concerns (especially policy
conflicts) with the named policy owner. Verify the spec solves the stated problem and that every open
question is answered or carried forward. Leave `build_decision: pending`. Commit `spec(NNNN): <title>`.

Finish with: requirement count, concerns needing owners, carried-forward questions.
