---
name: secure-api-review
description: Use when adding, changing or reviewing an HTTP endpoint, route, handler, request schema, auth, logging of request data, or anything in src/routes.mjs or src/app.mjs. Also for security review of a diff or PR touching APIs.
---

# Secure API review

Source of truth: `docs/policies/security.md` (owner: security lead). This skill is **advisory**.
Hard enforcement lives in `scripts/check-endpoints.mjs` (CI + `make policy`) and `guard-secrets` hook.

## Required for every endpoint
1. **Gateway JWT auth**: state-changing routes declare `auth: true`. Never parse JWTs in the service;
   trust only `x-gateway-user` set by the gateway.
2. **Schema validation with unknown-field rejection**: declare `schema` in the route; `validate()`
   rejects unknown fields with 400. Constrain types and string lengths.
3. **Audit events on state changes**: call `audit(action, { actor, resource })` after the change succeeds.
   Action names are `noun.verb_past` (`order.cancelled`).
4. **No PII in logs**: only `src/lib/log.mjs`; never pass email/phone/name/address/personnummer/ip
   as log fields, even though the logger redacts (defense in depth).
5. **Errors**: 5xx returns a generic message. No stack traces to clients.

## Procedure
1. Check the diff against the 5 rules above. Note file:line for each gap.
2. Run `./scripts/check-endpoints.sh` and include its full output in your summary.
3. Check tests exist for: 401 without auth, 400 on unknown field, audit emitted on success.
4. Summary format:
   ```
   secure-api-review: PASS|FAIL
   - [rule] file:line finding + fix
   check-endpoints output:
   <paste>
   ```
