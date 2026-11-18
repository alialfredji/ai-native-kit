---
id: "0001"
intent: ./intent.md
status: approved-for-build
tier: B
product_owner: "Ali"
policies_applied: [security@1.0, compliance-gdpr@1.0]
build_decision: go
---

# Spec: health-version

## Requirements
- R1: `GET /health` returns `{ "status": "ok", "version": "<semver>" }` with HTTP 200.
- R2: `version` equals `package.json` version at build time.
- R3: Endpoint stays unauthenticated and does no I/O per request.

## Non-goals
- Build time, git SHA, hostnames (Q2 answered: no; adds infra detail, fails constraint).

## Design
### API / data
Read `package.json` once at module load; return it in the handler. No new dependencies.
### UI
None.

## Policy review
| Policy | Applies? | How this spec complies | Concern |
|---|---|---|---|
| Security | yes | GET only, no state change, no secrets; semver is already public in release notes | none |
| Compliance / GDPR | no | no personal data | none |
| UX / accessibility | no | no UI | none |
| Brand / design system | no | no UI | none |

## Flagged concerns
- [x] C1: exposing version helps attackers fingerprint. Owner: security lead. Resolution: accepted; semver is public, no build metadata.

## Open questions
- Q1: answered, semver from package.json.
- Q2: answered, no build time.

## Acceptance checks
- Unit: handler returns exact body for current package version.
- Integration: `GET /health` → 200 and `status: ok`.
