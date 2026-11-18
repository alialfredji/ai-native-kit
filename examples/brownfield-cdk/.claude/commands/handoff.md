---
description: Write the durable handoff for a work item so the next session can resume cold
argument-hint: <work id>
---
Run `make -f ai/ai.mk ai-handoff id=$ARGUMENTS`, then update that `progress.md` with facts only:
stage, last `make -f ai/ai.mk ai-verify` result (last 3 lines), done (with evidence), in progress, next steps
(smallest first), what is NOT verified and why, open questions for a human. Also note the
branch and any worktree. Commit it with `Work: $ARGUMENTS`. Do this before ending any session
that leaves work unfinished.
