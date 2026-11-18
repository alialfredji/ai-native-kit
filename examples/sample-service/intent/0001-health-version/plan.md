---
id: "0001"
spec: ./spec.md
status: done
engineer: "Ali"
autonomy: auto
---

# Plan: health-version

## Files to change
- `src/routes.mjs`
- `test/unit/health.test.mjs`

## Work order
1. Write `test/unit/health.test.mjs` asserting R1 and R2. Run `make test`, confirm it fails on missing `version`.
2. In `src/routes.mjs`, read package.json once at module load; add `version` to the `/health` body.
3. `make verify`. Verifier subagent exercises `/health` plus `/orders` (neighbor flow).

## Proving tests
| Requirement | Test | Command |
|---|---|---|
| R1, R2 | test/unit/health.test.mjs | `make test` |
| R3 | test/integration/api.test.mjs "GET /health is public" | `make itest` |

## Risks
- Riskiest step: reading package.json relative path breaks if file layout changes. Mitigation: URL relative to module.
- What could break: load balancer health check if body shape changes. Only additive field, so safe.
- Blast radius: one route, read-only.

## Alternatives rejected
- Git SHA via env var: needs CI wiring and leaks build detail (spec non-goal).

## Parallelism
Single session: both steps touch the same route file.

## Deviations log
- none
