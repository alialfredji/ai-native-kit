---
name: secure-api-review
description: Use when adding, changing or reviewing an HTTP endpoint, route, handler, request schema, authentication, authorization, session, file upload, or logging of request data. Also for a security review of any diff touching an API or trust boundary.
---

# Secure API review

Source of truth: `docs/policies/security.md` (owner: security lead), informed by OWASP ASVS.
This skill is **advisory**. Hard enforcement: `make -f ai/ai.mk ai-policy` (project policy checks), the
`guard-secrets` hook, CI, and negative tests.

## For every endpoint or boundary
1. **Authentication**: who is the caller? Where is identity established (gateway, session)? Never trust a
   client-supplied user or account id.
2. **Authorization**: may THIS caller do THIS action on THIS resource? Check ownership on request and on
   retrieval. Authenticated is not authorized.
3. **Input**: schema with types, lengths and enums; unknown fields rejected; no injection (SQL, shell, path, template).
4. **State changes**: audit event with actor and resource; idempotent where retried.
5. **Data out**: return only fields the caller may see; no PII or secrets in logs, errors, traces.
6. **Errors and limits**: generic 5xx, no stack traces; rate limits and size caps where exposed.

## Procedure
1. Map the trust boundaries the diff touches (browser → API → queue → worker → store). Cite files.
2. Check each rule above; note file:line for each gap.
3. Propose abuse cases and make sure tests exist for them: another account's id, missing/expired session,
   unknown field, oversized input, replayed request.
4. Run `make -f ai/ai.mk ai-policy` and include its output.
5. Summary:
   ```
   secure-api-review: PASS | FAIL | INCOMPLETE (what was not readable)
   - [rule] file:line trigger → impact. Evidence. Fix.
   abuse-case tests: present | missing: <list>
   ```
A scanner's clean result does not prove business permissions are right.
