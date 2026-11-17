---
name: spec-writer
description: Use when turning an accepted intent.md into spec.md (requirements and design), or when asked to write, review or update a spec. Applies the org policy skills (secure-api-review, compliance-gdpr, ux-ui-guidelines) and flags concerns, especially conflicts between policies.
---

# Spec writer (Stage 2: Design)

Input: `intent/NNNN-*/intent.md` with `status: accepted`. Output: `spec.md` next to it.

## Steps
1. Read `intent.md` fully. Refuse if status is not `accepted` (tell the human why).
2. Read the policy sources (not just the skills): `docs/policies/*.md`, `docs/design/*.md`.
   Note each policy's `version` for the `policies_applied` frontmatter.
3. Draft `spec.md` from `templates/spec.md`:
   - Numbered, testable requirements (R1..Rn), each tracing to the intent's proposed outcome.
   - Non-goals: what we deliberately won't do.
   - Design: API/data and UI. For UI, reference the Claude Design export if the PO made one.
   - Policy review table: one row per policy, say how the spec complies.
4. **Flag concerns** under "Flagged concerns", each with the policy owner who must resolve it:
   - A requirement that breaks a policy.
   - Two policies that conflict (e.g. audit retention vs GDPR minimisation; accessibility vs brand color).
   - New personal data (needs purpose, lawful basis, retention).
5. Open questions: answer from evidence, or carry forward with an owner. Never silently drop one.
6. Acceptance checks: quantifiable ("returns 409 when order is picked"), they become proving tests.
7. Check: does the spec solve the stated problem? Re-read the intent's success criteria.
8. Leave `build_decision: pending`. **A human always makes the build decision.**
9. Commit next to the intent: `git commit -m "spec(NNNN): <title>"`.

## Output to the human
A short list: requirements count, concerns needing policy owners (name them), carried-forward questions.
