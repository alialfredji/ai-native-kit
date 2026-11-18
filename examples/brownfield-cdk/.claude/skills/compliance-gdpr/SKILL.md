---
name: compliance-gdpr
description: Use when a spec, plan or diff adds, stores, exports, shares or deletes personal data (customer names, emails, addresses, phone numbers, ids, order history, IP addresses), adds a third-party processor, or changes retention. Also for change-management questions about releases and approvals.
---

# GDPR and change-management check

Source of truth: `docs/policies/compliance.md` (owner: DPO / compliance). Advisory; the PO and
policy owner resolve flags before build.

## For each new or changed personal-data field, answer in spec.md
| Field | Purpose | Lawful basis | Retention | Erasure path | Leaves EU/EEA? |
|---|---|---|---|---|---|

## Flag to the DPO (do not decide yourself)
- Profiling or automated decisions with legal or similar effect.
- Special-category data (health, religion, biometrics...).
- Systematic monitoring of individuals.
- A new third-party processor or a transfer outside EU/EEA.

## Common conflicts to surface
- Audit-trail retention vs data minimisation: keep actor ids, not names/emails, in audit events.
- Analytics events vs consent: no personal identifiers in analytics without consent.
- Debug logging vs PII: logs never carry PII; use correlation ids.

## Change management
- Production release needs release-manager authorization (see docs/GATES.md). Prepare, don't pass.
- Never squash away `Work: NNNN` trailers: the commit chain is the audit trail.
