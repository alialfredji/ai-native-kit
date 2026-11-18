---
description: Greenfield start. Interview → project profile, glossary, first ADRs, walking skeleton with green verify
argument-hint: <one line: what are we building and for whom>
---
New project: $ARGUMENTS

1. **Interview** (one question at a time, max ~10): users and their task, the 3 critical journeys, data involved
   (personal? money?), boundaries (client, API, stores, external services), what must never happen, expected load,
   acceptable downtime/data loss, owners for product/security/release. Mark unknowns, don't guess.
2. Fill `docs/PROJECT-PROFILE.md` (remove `TODO(profile)` only where answered). Confirm the profile
   (`ai/config.json` profile) still fits; if not, say which and why.
3. `/grill` the 5-10 words that change behaviour → `GLOSSARY.md` + invariants.
4. ADRs for the first real decisions (stack, hosting, auth approach) from `ai/templates/adr.md`.
5. **Walking skeleton**: the thinnest end-to-end slice (one route/screen, one test per layer, CI green). Make every
   command in AGENTS.md real and `make verify` pass. Update `ai/stack.mk` to match.
6. Fill the Architecture section of AGENTS.md (5 lines max).
7. First work item: `/brief` (tier A) or `/intent` (B/C) for journey #1.
8. `make ai-doctor` must report 0 FAIL. Commit each step separately with `Work: chore`.
