# Project profile: orders-infra

Profile: **service**. The facts that decide which checks matter. Unknowns are marked, not guessed:
`TODO(profile)` = unknown, with who should answer. `/bootstrap` (greenfield) or `/onboard` (brownfield) fills this in.

## Purpose
TODO(profile): who uses this, and what task does it help them complete? (owner: product)

## Critical journeys (the few outcomes that must work)
1. TODO(profile)

## Data
- Personal / private / financial / operational data involved: TODO(profile)
- Where it is stored, what leaves the system: TODO(profile)
- Data agents may use: synthetic fixtures only (docs/DATA-ACCESS.md)

## Boundaries
<!-- client, API, database, queues, external services, agent tools -->
TODO(profile)

## Rules that must hold
See GLOSSARY.md "Invariants". The most important three: TODO(profile)

## Operational expectations
| Expectation | Value |
|---|---|
| Expected load | TODO(profile) |
| Acceptable response / completion time | TODO(profile) |
| Acceptable downtime and data loss | TODO(profile) |
| Cost constraints | TODO(profile) |
| Supported environments and old clients | TODO(profile) |

## Changes requiring deeper review
Default routing: `ai/policy/risk-routing.json`. Project-specific additions: TODO(profile)

## Profile defaults (service)
Focus: critical journeys, access control, isolation between customers, data correctness, recovery. Go deeper when money, sensitive data, complex permissions or external integrations enter.

| Tier | Extra checks for a service |
|---|---|
| A | targeted unit tests; verify |
| B | integration tests on the real request path; consumer compatibility |
| C | cross-account negative tests; rehearsed rollback / forward repair; owner sign-off |

## Evidence
- Setup and check commands: AGENTS.md
- Safe test data: TODO(profile)
- Preview / staging: TODO(profile)
- Release and recovery process: TODO(profile)

## Ownership
| Decision | Owner |
|---|---|
| Product | TODO(profile) |
| Security / data | TODO(profile) |
| Release | TODO(profile) |
| Agent configuration (guardrails) | TODO(profile) |
