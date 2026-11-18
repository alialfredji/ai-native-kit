# GLOSSARY

Words whose meaning changes behaviour. One definition each, with an example and a counterexample.
Owner decides; agents propose entries (intent-writer / spec-writer) and flag ambiguity instead of guessing.
Code, specs and tests use these exact words.

| Term | Definition | Example | Counterexample | Owner |
|---|---|---|---|---|
| **Order** | A customer's request for SKUs, created by `POST /orders`, identified by `id` | `{id:"1", sku:"BILLY", quantity:2}` | A cart: not persisted, no id | product owner |
| **Picked** | Warehouse has physically taken the items; the order can no longer be cancelled | Picking event received for order 7 | Order "being prepared" with no picking event | warehouse ops |
| **Actor** | The authenticated subject from `x-gateway-user`, recorded in every audit event | `actor: "u1"` | An email address or a name (PII, never stored as actor) | security lead |
| **State change** | Any request that creates, updates or deletes data. Requires gateway auth, schema and audit | `POST /orders` | `GET /health` | security lead |
| **Tier** | Risk class A/B/C that sets process and evidence (docs/RISK-TIERS.md) | Copy fix = A; auth change = C | Diff size | tech lead |
| **Work item** | One change moving through the loop, folder `intent/NNNN-slug/` | `intent/0001-health-version/` | A Jira ticket without an intent.md | tech lead |
| **Build decision** | The human "go/no-go" on a spec, `build_decision` in spec.md | PO sets `go` after concerns are resolved | An agent marking a spec approved | product owner |
| **Guardrail** | A file that defines what agents may do or how work is checked (`ai/policy/guardrail-paths.txt`) | `REVIEW.md`, hooks, CI | Product code in `src/` | platform |
| **Verified** | `make verify` passed on the exact current tree, as recorded by the Stop-hook gate | Gate ran verify after the last edit and it passed | An agent writing "all tests pass" | tech lead |

## Invariants (must hold on every path)
1. Every state change has an authenticated actor and emits exactly one audit event on success.
2. Unknown request fields are rejected, never ignored.
3. No personal data appears in logs.
4. A picked order is never cancelled.

## Open terms
- **Cancelled**: refund included or not? (intent 0002 Q3, owner: product owner)
