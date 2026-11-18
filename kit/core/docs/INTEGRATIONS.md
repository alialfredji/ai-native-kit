# Integrations outside the repo

## Claude Design (Stage 2, UI)
PO mocks the UI from intent.md in Claude Design, iterates, exports to Claude Code. Link the export in
spec.md → Design → UI. Engineers implement with the screenshot loop (skill `ux-ui-guidelines`).

## Managed Code Review (Stage 5)
Alternative to `claude-review.yml`: an admin enables Code Review and selects repos. `@claude review`
requests a fresh review. Same REVIEW.md applies.

## Claude Security: recurring scans (Stage 6)
Prereqs (per the playbook, public beta): Claude Enterprise, Anthropic GitHub App on github.com,
Claude Code on the Web enabled, Extra Usage with a spend limit, premium seats for scan operators,
admin enables it in claude.ai admin settings → Claude Code. Consumption billing.
1. Connect repos; group into projects by repo, service or team.
2. Baseline full scan on critical repos (expect findings in "clean" code).
3. Schedule per project (weekly default). Scope big/mixed repos to a directory or branch.
4. Triage by confidence rating. Dismiss with a recorded reason so it doesn't resurface.
5. Bounded fixes: suggested patch → Claude Code on the web → PR gate. Wider issues → intent.md.
6. Add an eval per fixed vulnerability class.
7. Export CSV/Markdown/webhooks to your tracker and audit system.
Complements, does not replace, static analysis and dependency scanning.

## Claude Tag: incident response (Stage 6)
Slack channel member with its own identity, first responder for new incidents. Channel history is
the audit trail; anyone in the channel can steer, test hypotheses, authorize actions. Claude verifies
the metric is back to baseline (via MCP), confirms in-thread, writes the post-mortem to
`docs/lessons/`. Small fixes → PRs; larger → intent.md.

## MCP deploy tools
Expose deploy / status / rollback as MCP tools scoped per environment, instead of shell scripts with
credentials. `ai/scripts/rollback.sh` is the local stand-in.

## OpenTelemetry
Enable Claude Code's OTel export to measure concurrent sessions per engineer, tool usage and cost
(docs/METRICS.md).

## Bedrock / Vertex / Foundry
`claude-code-action` and `claude -p` can route model calls through your cloud provider for data
residency. Set it per the action's docs.
