# Project profile: sample-service

Profile: **service**. Filled in for the sample; unknowns would stay marked `TODO(profile)`.

## Purpose
Customers place and (soon) cancel orders without contacting support. Owner: product owner.

## Critical journeys
1. Create an order (`POST /orders`) as an authenticated customer.
2. Cancel an unpicked order (intent 0002, not built yet).
3. Operators check the running version (`GET /health`).

## Data
- Personal data: customer identity arrives as `x-gateway-user` (an opaque id). No names, emails or addresses stored.
- Stored: orders in memory (sample). Nothing leaves the system except audit events (actor id, resource).
- Data agents may use: synthetic fixtures in `test/` only.

## Boundaries
API gateway (verifies JWT, ADR-0004) → this service (`src/app.mjs`) → in-memory store. Audit log → stdout.

## Rules that must hold
GLOSSARY.md invariants. Top three: every state change has an actor and one audit event; unknown fields are
rejected; no PII in logs.

## Operational expectations
| Expectation | Value |
|---|---|
| Expected load | sample: n/a |
| Acceptable response time | p95 < 200 ms for `/orders` |
| Acceptable downtime and data loss | sample: in-memory, data loss accepted |
| Cost constraints | zero runtime dependencies (ADR-0005) |
| Supported environments | Node 20+ |

## Changes requiring deeper review
`src/routes.mjs` (API contract, tier B), anything touching `x-gateway-user`/auth (tier C), `src/legacy/v1` (frozen).

## Profile defaults (service)
Focus: critical journeys, access control, isolation between customers, data correctness, recovery.

| Tier | Extra checks for a service |
|---|---|
| A | targeted unit tests; verify |
| B | integration tests on the real request path; consumer compatibility |
| C | cross-account negative tests; rehearsed rollback / forward repair; owner sign-off |

## Evidence
- Commands: AGENTS.md. Endpoint policy: `make policy` (scripts/check-endpoints.mjs).
- Safe test data: synthetic users `u1`, `u2` in tests.
- Preview / staging: not set up (sample).
- Release and recovery: `ai/scripts/rollback.sh staging`.

## Ownership
| Decision | Owner |
|---|---|
| Product | product owner |
| Security / data | security lead |
| Release | release manager |
| Agent configuration (guardrails) | platform + tech lead |
