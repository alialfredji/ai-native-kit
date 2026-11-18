---
description: Stage 3-4. Implement an approved plan.md with tests, verify, open a PR
argument-hint: <work id>
---
Implement work item $ARGUMENTS from `intent/$ARGUMENTS-*/plan.md` (status: approved) or `brief.md` (tier A).

1. Create a branch `work/$ARGUMENTS-<slug>` (or use the current worktree branch).
2. Follow the work order. Write proving tests first where the plan says so.
3. After each step: `make test` (and `make itest` if routes changed). Iterate until green before moving on.
4. Commit per step with trailer `Work: $ARGUMENTS`. If you depart from the plan, add a line to its
   Deviations log in the same commit.
5. Run `make -f ai/ai.mk ai-verify` and paste its output.
6. Run the `verifier` subagent (and for UI, screenshots via the playwright MCP at 390px and 1280px) with id $ARGUMENTS. Fix anything it reports, re-run verify.
7. Set plan.md `status: done` only when verifier says PASS. Commit.
8. Ask before pushing. Then `git push -u origin HEAD` and open a PR using `.github/pull_request_template.md`,
   pasting verify output and the verifier report as evidence.
