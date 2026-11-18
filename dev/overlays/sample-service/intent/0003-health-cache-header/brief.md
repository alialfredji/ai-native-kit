---
id: "0003"
title: health-cache-header
tier: A
status: approved
owner: "Ali"
---

# Brief: health-cache-header

## Problem and outcome
The load balancer and CDN cache `/health` for up to 60s, so a rollback shows the old version. After this,
`/health` responses are never cached.

## Acceptance criteria
- `GET /health` returns `cache-control: no-store`.
- Other routes keep their current headers (no change to `/orders`).

## Rules that must remain true
`/health` stays public and does no I/O per request (spec 0001 R3).

## Files to change
- `src/app.mjs`
- `test/integration/api.test.mjs`

## Evidence
`make itest` with a new assertion on the header; `make verify`. Not checked: real CDN behaviour.

## Release and recovery
Revert the commit. No data or contract change.
