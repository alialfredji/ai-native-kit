---
name: retro
description: Use after a session with corrections, a failed run, a review that caught something, an incident, or when asked to improve how agents work in this repo. Turns repeated pain into the smallest lasting fix.
---

# Retro: improve the working environment, not just the code

1. Gather: the task, what went wrong or was corrected, review findings, failed checks, time spent.
2. Classify each correction: **defect** (needs a regression test) · **reusable rule** (lint/type/boundary check,
   AGENTS.md line, skill, glossary entry) · **preference or one-off** (no lasting rule).
3. For each recurring or costly cause, pick the smallest fix that would have caught it, preferring mechanical
   enforcement (test, lint, boundary rule, hook) over prose.
4. Rank **at most three**. For each: what it catches, false-positive cost, how to verify it works (rerun the past case).
5. **Wait for the owner to choose.** Guardrail changes (hooks, REVIEW.md, policy, evals) are proposals for a human to make.
6. Add an eval case if the failure was an agent behaviour (`ai/evals/cases/`, via a human).
