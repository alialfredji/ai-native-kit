# Roles: who does what, where

| Role | Responsibility | Where in this repo | Tooling |
|---|---|---|---|
| **Originator (anyone)** | Brainstorm with Claude into intent.md, in own words | `/intent`, `intent/NNNN-*/intent.md` | Claude Code, or claude.ai/Cowork + version-control connector |
| **Product owner** | Review/correct intent.md and spec.md; set `status: accepted`; resolve flagged concerns with policy owners; set `build_decision` | `intent.md`, `spec.md` frontmatter | Claude Design for UI mocks |
| **Engineer** | Plan mode, iterate plan.md, run parallel sessions, steer agents, own the PR | `/plan`, `/build`, `/fix-bug`, `make -f ai/ai.mk ai-worktree` | Claude Code |
| **Tech lead** | Own REVIEW.md, the human-review threshold, monthly reviewer tuning; review CLAUDE.md changes | `REVIEW.md`, `CLAUDE.md`, CODEOWNERS | |
| **Platform / infra** | Intent repo, hooks, managed settings, evals, CI, MCP deploy tools, OTel | `.claude/hooks/`, `managed-settings/`, `.github/workflows/`, `ai/` | |
| **Policy owner** (security, DPO, design) | Own the policy source of truth; sign off skill changes | `docs/policies/`, `docs/design/`, matching `.claude/skills/` | |
| **Code owner / release manager / change mgmt** | Approve PRs and prod releases | CODEOWNERS, `production` environment | branch protection, hooks |
| **Service owner / on-call** | Triage maintain-loop findings and Claude Tag incidents: fix now / schedule / dismiss | `ai/maintain/`, `docs/lessons/` | Claude Tag (Slack) |
| **Security lead** | Connect repos to scheduled Claude Security scans, triage findings | `docs/INTEGRATIONS.md` | Claude Security |

## Human gates (attention goes here, nowhere else)
1. PO accepts intent (`status: accepted`).
2. PO + policy owners resolve concerns; PO sets `build_decision: go`.
3. Engineer approves plan.md.
4. Code owner approves PR (AI review informs, never decides).
5. Release manager authorizes production.
6. On-call triages anomalies.
