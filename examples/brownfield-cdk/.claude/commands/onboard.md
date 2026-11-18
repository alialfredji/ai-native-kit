---
description: Brownfield start. Map the codebase, verify real commands, draft the profile, protect hotspots. Changes no product code
argument-hint: [area to focus on]
---
Existing codebase. Focus: $ARGUMENTS (default: whole repo). **Do not change product code in this command.**

1. **Commands that actually work**: find build/test/lint/run commands (package.json, Makefile, CI files, README).
   Run each; record exact command, runtime and healthy output. Put them in `ai/stack.mk`. Anything broken goes in
   the report, not fixed silently.
2. **Map** (delegate digging to `researcher`): entry points, modules, where business rules live, data stores,
   external services, generated and vendored code. Cite files. Observed vs inferred.
3. **Hotspots**: `make -f ai/ai.mk ai-hotspots`. Top 5 by churn × size become candidates for characterisation tests.
4. **Protected paths**: propose entries for `ai/policy/protected-paths.txt` (generated, vendored, frozen legacy)
   and rules for `ai/policy/boundaries.json` that the code already obeys. A human applies them (guardrails).
5. **Profile**: draft `docs/PROJECT-PROFILE.md` from evidence. Every unknown keeps `TODO(profile)` + who can answer.
6. **Glossary**: list terms used inconsistently across code, docs and tickets (two meanings = open term).
7. **Existing instructions**: if there was an old CLAUDE.md / AGENTS.md / .cursorrules, merge the true parts into
   AGENTS.md, drop stale and duplicate lines, list what you removed and why. Check `.ai-native/incoming/` for kit
   files that were not written because yours existed, and propose a merge.
8. **Characterisation plan**: for the top 3 risky paths, the external behaviour to pin with tests before anyone
   refactors (preserve intended behaviour; list known defects separately).
9. Report: commands table, map, hotspots, proposed protected paths/boundaries, profile unknowns, glossary
   conflicts, instruction merges, characterisation plan. Then `make -f ai/ai.mk ai-doctor`.
