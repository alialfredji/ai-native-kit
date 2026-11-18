---
description: Two independent reviews (spec + engineering) of a PR or branch, merged into one validated report
argument-hint: [PR number] (default: current branch vs main)
---
Target: PR "$ARGUMENTS" (if empty: current branch vs main). Get the head commit sha.

1. `node ai/scripts/classify-change.mjs --base origin/main --json` for the rule tier and required checks.
2. Run the `spec-reviewer` subagent and the `code-reviewer` subagent **separately** (fresh contexts) on the
   same base/head. Do not pass the builder's summary to them.
3. Merge their findings into one review in REVIEW.md format. Required checks = rules ∪ additions.
4. Write `out/review.json` per `ai/schemas/review-report.schema.json` and run
   `node ai/scripts/validate-review.mjs out/review.json --commit <head sha>`. Show its output.
5. Disagreement between reviewers: resolve with a test, the source, an owner decision, or state the uncertainty.
