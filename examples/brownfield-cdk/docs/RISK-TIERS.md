# Risk tiers: size the process to the consequence

"Small diff" is a weak measure of risk. A one-line authorization change can expose every account.
Judge **impact, reach, exposure, reversibility, uncertainty, detection**. No precise score needed.

| Tier | Example | Artifacts | Evidence | Human | Unattended factory? |
|---|---|---|---|---|---|
| **A** bounded, reversible | copy, layout, docs, small isolated fix | `brief.md` | targeted tests + verify; screenshots for UI | code owner merges | yes (after pilot) |
| **B** broader behaviour | API contract, retry semantics, shared module, dependency | intent → spec → plan | acceptance scenarios incl. failure families; integration evidence | owner review | no |
| **C** sensitive or hard to reverse | authz, secrets, data migration, infra/IAM, agent config | B + ADR if architectural | negative tests, rehearsed recovery, threat review | named owner signs off | never |

## How the tier is decided
1. **Rules set the minimum** (`ai/policy/risk-routing.json`, read from the base branch in CI): paths and diff
   content trigger tiers and required checks. `make -f ai/ai.mk ai-classify` shows the result for your branch.
2. **The AI may add**: a reviewer can notice that an innocent helper is on the auth path and raise the tier
   or add checks. It may never lower the tier or drop a required check.
3. **Humans decide exceptions**: lowering a rule-based tier needs the policy owner, recorded in the PR.
4. **Required checks = rule checks ∪ approved AI additions.** An incomplete review counts as a fail.
5. The author's own "low risk" label is not the classifier.

## Profiles shift the defaults
`docs/PROJECT-PROFILE.md` lists what the chosen profile emphasises (a script cares about safe reruns;
a customer app about isolation between customers; regulated systems about traceability).
