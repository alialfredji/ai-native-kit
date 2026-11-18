---
id: "NNNN"
intent: ./intent.md
status: draft            # draft | approved-for-build | rework
tier: B                  # B | C  (ai/policy/risk-routing.json sets the minimum; only raise)
product_owner: ""
policies_applied: []     # e.g. [security@1.2, compliance-gdpr@1.0, ux-ui@1.1]
build_decision: pending  # pending | go | no-go   (always set by a human)
---

# Spec: <title>

## Requirements
<!-- Numbered, testable. R1, R2... Each traces to the intent's outcome. -->
- R1:

## Non-goals

## Design
### API / data
### UI (if any)
<!-- Link the Claude Design export or mock. States: loading, empty, error, success. -->

## Policy review
| Policy | Applies? | How this spec complies | Concern |
|---|---|---|---|
| Security (docs/policies/security.md) | | | |
| Compliance / GDPR (docs/policies/compliance.md) | | | |
| UX / accessibility (docs/design/UX.md) | | | |
| Brand / design system (docs/design/DESIGN-SYSTEM.md) | | | |

## Flagged concerns
<!-- Especially where two policies conflict. Each needs a named policy owner and a resolution BEFORE build. -->
- [ ] C1: ... (owner: , resolution: )

## Open questions
<!-- Copied from intent.md: answered here, or carried forward with an owner. -->

## Invariants
<!-- Rules that must hold on every path (link GLOSSARY.md). Each needs a falsifiable test. -->

## Acceptance scenarios
<!-- Quantifiable. These become the proving tests in plan.md. Cover the families that apply:
normal · boundary · invalid · unauthorized · interrupted · repeated/concurrent · compatibility -->
| # | Family | Given / when | Then |
|---|---|---|---|
| S1 | normal | | |
| S2 | unauthorized | | |
