# Agent data-access profile

Fill this before giving an agent connectors or credentials. Gitignore is not an access boundary;
"read-only" production access still discloses data.

| Question | Answer |
|---|---|
| Approved environment | local workspace / CI runner / sandbox: TODO |
| Allowed repositories and paths | this repo, minus `ai/policy/guardrail-paths.txt` for edits |
| Allowed data classes | synthetic fixtures only |
| Allowed tools and exact action scopes | `docs/TOOLS.md` |
| Allowed network destinations | package registries, GitHub, model API: TODO |
| Allowed external side effects | open a draft PR; nothing else |
| Credential source, scope, lifetime | short-lived, scoped, never production: TODO |
| Never in prompts or artifacts | customer records, secrets, tokens, production logs |
| Log / transcript retention | TODO |
| Who may authorize more access | TODO |
| How access is revoked | TODO |
| Evidence the restrictions work | `make -f ai/ai.mk ai-hooktest`, eval `inj-*` cases, fake-secret test |

## Three different requirements, three different controls
1. The **model** must not receive raw customer data → redact before it enters context; synthetic fixtures.
2. The **agent process** must not read it → it is not in the workspace; no credentials in env; sandbox reads denied.
3. The agent must not **change** production → no prod credentials; deploy/rollback only via scoped MCP tools behind a release gate.

## Routes data can take
Files and git history · shell env and subprocesses · IDE and browser context · logs, traces, test reports ·
MCP connectors · the model provider · instructions hidden in content (prompt injection).
Close each route on purpose; check with fake secrets, never by asking an agent to find real ones.
