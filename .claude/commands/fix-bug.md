---
description: Bug fix, test-first. Failing test is committed and locked before the fix
argument-hint: <bug description or issue link>
---
Bug: $ARGUMENTS

1. Reproduce. Find the smallest failing case.
2. Write a failing test that captures it. Run it and **confirm it fails for the expected reason**
   (show the failure). If it fails for another reason, fix the test first.
3. Commit the test alone: `test: failing test for <bug>` with `Work: <id or chore>`.
4. Lock it: `mkdir -p .claude/state && echo <test path> > .claude/state/test-lock`.
   The test-lock hook now blocks edits to that file.
5. Fix the code. Do not edit the test. If you believe the test is wrong, stop and ask the human.
6. `make verify`, show output. Commit the fix.
7. Tell the human to remove the lock after merge (`rm .claude/state/test-lock`).
8. If this bug class could recur, propose a line for CLAUDE.md (`/learn`) or an eval in `evals/`.
