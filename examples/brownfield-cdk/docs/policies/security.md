---
policy: security
version: 1.0
owner: "security lead"
enforced_by: [skill secure-api-review, hook guard-secrets, make -f ai/ai.mk ai-policy (project checks), CI policy job, REVIEW.md pass 2]
---

# Security policy (source of truth)

Skills are generated from this file. Change this first, get owner sign-off, then update the skill.

## API
- **auth**: every state-changing route (POST/PUT/PATCH/DELETE) requires gateway JWT auth (`auth: true`).
  The gateway verifies the JWT; services trust only `x-gateway-user` and never parse tokens themselves.
- **schema**: every route with a body declares a schema. Unknown fields are rejected (400), not ignored.
- **audit**: every state change emits `audit(action, { actor, resource, outcome })`.
- **errors**: 5xx responses never include stack traces or internal messages.
- **limits**: request bodies capped (64 KiB default).

## Data and logs
- No PII in logs: email, phone, name, address, personnummer, IP. Use `src/lib/log.mjs` (redacts).
- No secrets in code, config or diffs. Secrets come from the secret manager at runtime.

## Dependencies
- No new runtime dependency without an intent.md. Agents never bump versions.

## Agents
- Agents run sandboxed with network allowlists and short-lived scoped tokens. No standing prod credentials.
- Deploy, status, rollback are MCP tools scoped per environment, not scripts with credentials.
