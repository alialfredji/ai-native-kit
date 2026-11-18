---
policy: compliance-gdpr
version: 1.0
owner: "data protection officer / compliance"
enforced_by: [skill compliance-gdpr, spec.md policy table, REVIEW.md pass 3]
---

# Compliance policy: GDPR and change management (source of truth)

## Personal data (GDPR)
- **Data minimisation**: collect only fields a requirement needs. Every new personal-data field in a spec
  names its purpose and lawful basis.
- **Retention**: every new store of personal data states a retention period and deletion mechanism.
- **Data subject rights**: new personal-data stores must support export and erasure by customer id.
- **DPIA trigger**: flag for the DPO when a change adds profiling, large-scale special-category data,
  systematic monitoring, or a new third-party processor.
- **Transfers**: no personal data to processors outside the EU/EEA without a DPO-approved mechanism.

## Audit trail
- The commit chain intent → spec → plan → diff → PR → incident is the audit trail. Do not squash away
  `Work: NNNN` trailers. PRs link the work item.
- Agent actions in CI run under the agent's own identity so logs separate agent from human.

## Change management
- Production releases need release-manager authorization (CI `production` environment + hook).
- Protected paths and frozen code need code-owner approval (CODEOWNERS + branch protection).
- Policy or skill changes need policy-owner sign-off (CODEOWNERS on `docs/policies/` and `.claude/skills/`).
