---
description: Stage 3. Produce plan.md from intent + spec (run in plan mode, Shift+Tab)
argument-hint: <work id>
---
Work item $ARGUMENTS. Read `intent/$ARGUMENTS-*/intent.md` and `spec.md`.

Refuse (and say why) unless spec.md has `build_decision: go`. Run `make -f ai/ai.mk ai-classify` and record the tier; if rules
raise it above the spec's tier, stop and tell the human.

Explore the codebase read-only (delegate wide searches to the `researcher` subagent). Produce a plan
following `ai/templates/plan.md`: files to change (backticked paths), work order, proving test per
acceptance scenario (written from the spec before reading the implementation, see `test-design`), risks, rejected alternatives, which steps can run in parallel worktrees.

Then interrogate your own plan before showing it:
- What could break? Which step is riskiest and why?
- Which alternatives did you reject and why?
- Could someone who never saw this conversation implement from the plan alone?

When the human approves, write `plan.md` (status: approved), commit `plan(NNNN): <title>`.
