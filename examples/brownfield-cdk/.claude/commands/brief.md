---
description: Tier A. Write a one-page change brief (the whole plan for a bounded, reversible change)
argument-hint: <the change, in your words>
---
Change: $ARGUMENTS

1. Run `make -f ai/ai.mk ai-classify` (or `node ai/scripts/classify-change.mjs --files <paths you expect to touch>`).
   If rules say tier B or C, stop: say so and use `/intent` instead. You may not lower a tier.
2. `./ai/scripts/new-work.sh <slug> A`, fill `brief.md`: problem and outcome, observable acceptance criteria
   (including the failure case), rules that must stay true, files to change, evidence, how to undo.
3. If any answer reveals risk (auth, data, money, hard to undo), it is not tier A: say so.
4. Show the brief, ask what is wrong, commit `brief(NNNN): <title>` with `Work: NNNN`.
