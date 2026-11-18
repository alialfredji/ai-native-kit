---
name: test-design
description: Use when writing or reviewing tests, choosing what to test, reproducing a bug, deciding unit vs integration vs end-to-end, or when tests pass but you are not sure they prove anything. Also for mutation checks on important rules.
---

# Test design: choose evidence for the failure you fear

## 1. Start from the requirement, not the code
Write the test cases from the acceptance scenarios (brief/spec) and GLOSSARY.md invariants **before** reading the
implementation. Expected results come from requirements or independent examples, never from copying the code's
branching. Then read the code to add cases for risks you find.

## 2. Pick the narrowest level that convinces
| Level | Use for | Misses |
|---|---|---|
| Unit | rules, boundaries, parsing, formatting | real DB/browser behaviour |
| Integration | queries, transactions, adapters, auth on the real request path | the whole journey |
| End-to-end (Playwright) | critical journeys, user-visible behaviour | slow, many failure sources |
| Exploratory | odd states, interruptions | repeatability |
Add a broader test where the connection itself is the risk.

## 3. Cover the families that apply
normal · boundary (empty, one, max, date edges, odd characters) · invalid · **unauthorized** (another account,
removed user, expired session) · interrupted (timeout, crash mid-way) · repeated/concurrent (double submit,
duplicate delivery) · compatibility (old clients, migrated data).

## 4. Test quality over volume
- Would it fail if the behaviour were wrong? Assert contents, not "success" messages.
- Are you mocking the very boundary that could fail?
- Does it run alone, in any order, with fixed time and seeded data?
- Coverage shows what executed, not what was checked.
- Check important invariants with a mutation run: `make -f ai/ai.mk ai-mutate file=<path>`. A surviving mutant on a rule
  that matters = a missing assertion. Kill meaningful mutants; don't chase a score.

## 5. Bug fixes
Reproduce → failing test that fails **for the expected reason** (show it) → commit → `./ai/scripts/test-lock.sh lock <file>`
→ fix code only.

## 6. Report honestly
Passed, failed, skipped and not-run are different. Say what the tests do not establish (load, security, real integrations).
