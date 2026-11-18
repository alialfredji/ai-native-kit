---
description: Sweep a Claude-opened PR until green; only code-owner approval left
argument-hint: <PR number>
---
PR #$ARGUMENTS. Loop until done:
1. `gh pr checks $ARGUMENTS` and `gh pr view $ARGUMENTS --comments`.
2. For each failing check: read the log (`gh run view <id> --log-failed`), fix, `make -f ai/ai.mk ai-verify`.
3. For each unresolved review comment: address it or reply with a reason if you disagree.
4. Commit with the work item trailer, push (ask first), re-check.
Stop when all checks pass and no unresolved comments remain. Report: what you fixed, what you
declined and why, and that it now awaits code-owner approval. Never merge.
