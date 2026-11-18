---
description: Add a correction to AGENTS.md after a repeated mistake
argument-hint: <the mistake and the correction>
---
Mistake and correction: $ARGUMENTS

Add ONE short line to the right section of `AGENTS.md` (Never, How to work, or Known error patterns).
Never to CLAUDE.md (it only imports AGENTS.md). Keep AGENTS.md under ~100 lines: merge or remove a stale line and say which.
If the rule is a policy that must always hold, say so and propose a hook or lint rule instead,
because AGENTS.md is advisory (see the `retro` skill). Commit `docs(agents): <rule>` with `Work: chore`.
