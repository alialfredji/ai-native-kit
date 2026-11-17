# CLAUDE.md

Read at the start of every session. Keep under one page. Changes are reviewed like code.
Rule: when Claude makes the same mistake twice, add the correction here (`/learn`).

## Commands (each exits non-zero on failure)
| Command | What | Healthy output ends with |
|---|---|---|
| `make build` | import every module | `build ok (N modules)` |
| `make test` | unit tests | `ℹ fail 0` |
| `make itest` | integration, boots server on a random port | `ℹ fail 0` |
| `make lint` | syntax + house rules | `lint ok (N files)` |
| `make policy` | security rules for every route | `check-endpoints ok (N routes)` |
| `make verify` | all of the above | `verify ok` |
| `make gen` | regenerate `src/generated/` | `gen ok (N routes)` |
| `make status` | stage of every work item | table |

"Done" means `make verify` passed and you showed its output. The Stop hook enforces this.

## How work flows
`intent/NNNN-slug/`: `intent.md` → `spec.md` → `plan.md` → code + tests → PR.
- No code without a `plan.md` whose spec has `build_decision: go`.
- Commits that touch `src/` or `test/` carry a `Work: NNNN` trailer (or `Work: chore`).
- If you depart from `plan.md`, update its Deviations log in the same commit (commit-msg hook checks).
- Bug fix: failing test first, commit it, then fix without touching the test (`/fix-bug`).

## Conventions
- Node 20+, ESM (`.mjs`), zero runtime dependencies.
- New endpoint = an entry in `src/routes.mjs` with explicit `auth`, `schema`, `audit`.
- Log only via `src/lib/log.mjs`. Never `console.*` in `src/`. Never log PII.
- Tests: `node:test` + `node:assert/strict`, next to the layer they test (`test/unit`, `test/integration`).

## Never
- Never skip or delete a failing test.
- Do not bump dependency versions.
- `src/legacy/v1/` is frozen. `src/generated/` is generated: change `src/routes.mjs`, run `make gen`.
- Never push to main or force push. Agent output always arrives as a PR.
- Never read `.env*` or `secrets/`.

## Architecture
`server.mjs` (http) → `app.mjs` (routing, auth, validation, errors) → `routes.mjs` (handlers).
Auth is done by the API gateway; the app trusts `x-gateway-user`. Policies: `docs/policies/`.

## Known error patterns
- Node test runner: pass files explicitly (`$(find ...)`), directory args differ across Node versions.
- `fetch` in integration tests needs `127.0.0.1`, not `localhost` (IPv6 resolution on CI).
