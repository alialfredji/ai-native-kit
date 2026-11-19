---
description: Existing project. Scan code, run real commands, ask the team what only they know; output a review page. Changes no product code
argument-hint: [area to focus on]
---
Use the `project-onboarding` skill. Focus: $ARGUMENTS (default: whole repo). **Change no product code, tests or policy.**

1. **Commands**: find build/test/lint/run commands (package.json, Makefile, CI files, README, pyproject). Run each
   (time-boxed). Working ones → `command` findings with the run output as evidence. Failing ones → `broken_command`.
2. **Map** (delegate digging to `researcher`): entry points, modules, where business rules live, data stores,
   external services. → one `architecture` finding + `profile_fact` findings (boundaries, data) with file evidence.
3. **Protect**: generated, vendored and frozen code (headers like "generated", "DO NOT EDIT", vendor dirs, build
   output) → `protected_path` findings.
4. **Boundaries the code already obeys** (e.g. domain never imports http) → `boundary_rule`. Verify by grep; cite it.
5. **Risk**: `make -f ai/ai.mk ai-hotspots` → top `hotspot`s; dangerous scripts/targets
   (deploy, delete, migrate) → `risk` or `routing_trigger`.
6. **Words**: terms used inconsistently across code/docs → `glossary_term` (if clear) or `question` (if not).
   Rules the code enforces that look like invariants → `invariant`.
7. **Old instructions** (CLAUDE.md, .cursorrules, AGENTS.md, files in `.ai-native/incoming/`) → `instruction_merge`
   listing what to keep and drop, with the conflicts you saw.
8. **Questions** for what only people know (skill section "Questions"). Always include at least one
   `"topic": "purpose"` and one `"topic": "domain"` question, even if the README seems to answer them: put the
   README's version in `suggested` for the team to confirm. Render fails without them.
9. Write `onboarding/findings.json`, run `make -f ai/ai.mk ai-onboard-render` (fix any validation error it reports), and tell the
   human: open `onboarding/review.html`, decide every card, download, run `make -f ai/ai.mk ai-onboard-import && make -f ai/ai.mk ai-onboard-apply`,
   then `/confirm`. Report counts per kind and anything you could not determine.
