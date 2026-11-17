---
description: Add a correction to CLAUDE.md after a repeated mistake
argument-hint: <the mistake and the correction>
---
Mistake and correction: $ARGUMENTS

Add ONE short line to the right section of `CLAUDE.md` (Never, Conventions, or Known error patterns).
Keep CLAUDE.md under one page: if it grows past ~60 lines, merge or remove a stale line and say which.
If the rule is a policy that must always hold, say so and propose a hook or lint rule instead,
because CLAUDE.md is advisory. Commit `docs(claude): <rule>` with `Work: chore`.
