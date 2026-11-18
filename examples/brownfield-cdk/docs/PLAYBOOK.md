# The AI-native SDLC: practical extraction

Source: [The AI-Native SDLC Playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook) (Anthropic).
This file is our condensed, opinionated reading of it and where each idea lives in this repo.

## The core idea
Code generation is now fast. The bottleneck moved to the human-paced steps around it: planning,
review, release. Fix: a loop of six stages where **each stage commits a versioned artifact that
triggers the next**, and humans spend attention at **gates** (reviewing what agents flag) instead of
doing each stage from scratch. The commit chain is the audit trail.

```
 Plan        Design       Build        Test            Deploy               Maintain
 intent.md → spec.md   →  plan.md   →  diff + tests →  PR + review     →    incident record
   ▲  PO gate    PO+policy   eng gate     verify         code owner +            │
   │             gate                     evidence       release gate            │
   └──────────── anomaly / scan finding / Claude Tag incident becomes intent.md ─┘
```

## Stage by stage (what to actually do)
| Stage | Practice | In this repo |
|---|---|---|
| 1 Plan | Brainstorm with Claude; analyst questions; write intent.md from an org template in the originator's words | `/intent`, skill `intent-writer`, `ai/templates/intent.md`, `ai/scripts/new-work.sh` |
| 2 Design | One session turns accepted intent into spec.md applying brand/security/compliance/UX skills; flag policy conflicts; human makes build decision. Later automate: merged intent opens spec PR | `/spec`, skill `spec-writer` + policy skills, `spec-from-intent.yml` |
| 2 Design (UI) | PO mocks in Claude Design from intent.md, exports to Claude Code | `docs/design/UX.md` workflow |
| 3 Build | Plan mode first: files, order, proving tests. Interrogate risks. Plan good enough for a stranger. Commit plan.md; update it when you deviate | `/plan`, `ai/templates/plan.md`, `.githooks/commit-msg` + `ai/scripts/plan-drift.mjs` |
| 3 Build | Auto mode only once guardrails are mature, for tight specs with small blast radius | `plan.md` `autonomy:` field |
| 3 Build | CLAUDE.md: `/init`, trim to day-one needs, under a page, in git, add a line when a mistake repeats | `AGENTS.md` (+ thin `CLAUDE.md`), `/learn` |
| 3 Build | Skills for policies that must be applied consistently; advisory, so back them with hooks/CI | `.claude/skills/*`, `make -f ai/ai.mk ai-policy` |
| 3 Build | Fast per-file hooks: protected paths, format+lint, no credentials. Heavy checks at commit/PR | `.claude/hooks/*`, `.githooks/*`, `ci.yml` |
| 3 Build | Parallel sessions in worktrees (start 2-3), split by files touched; subagents for scoped jobs | `make -f ai/ai.mk ai-worktree`, `.claude/agents/*` |
| 4 Test | Give Claude a way to check itself: one command, non-zero on failure, healthy output in CLAUDE.md, quantified targets | `ai/ai.mk`, `make -f ai/ai.mk ai-verify`, Stop-hook verify gate |
| 4 Test | Bug fixes: failing test first, commit it, lock it, fix code | `/fix-bug`, `test-lock` hook |
| 4 Test | UI: screenshot → compare with mock → adjust, 2-3 rounds | skill `ux-ui-guidelines` |
| 4 Test | Evals: 20-50 real tasks, run headless in CI on config change + nightly, gate on pass rate, every incident becomes an eval | `ai/evals/`, `evals.yml` |
| 5 Deploy | AI review on every PR with REVIEW.md (passes, severity, nit cap, exclusions); `@claude` fix loop; monthly tuning | `REVIEW.md`, `claude-review.yml`, `/review`, `/pr-green` |
| 5 Deploy | Hooks as approval gates (allow/ask/block); blocks explain the route to approval; non-negotiables in managed settings | `production-gate` hook, `managed-settings/` |
| 5 Deploy | `claude -p` for judgment in pipelines (triage, flaky summary, changelog); read-only first; agent output only as PRs; sandboxed, short-lived tokens; deploy/rollback as scoped MCP tools; autonomy tiered by env; one-command rollback rehearsed | `ai/scripts/triage-build.sh`, `deploy.yml`, `ai/scripts/rollback.sh` |
| 6 Maintain | Deterministic watcher calls Claude only on breach; 1σ log, 2σ diagnose read-only, 3σ PR or runbook; confidence gate between stages; diagnosis becomes intent.md | `ai/maintain/`, agent `adversarial-reviewer`, skill `incident-to-intent` |
| 6 Maintain | Claude Security scheduled scans; triage by confidence; fixes via PR gate; eval per vuln class | `docs/INTEGRATIONS.md` |
| 6 Maintain | Claude Tag in Slack as first responder; post-mortem into version-controlled lessons | `/incident`, `docs/lessons/` |

## Rules worth tattooing
1. Every stage produces a file in git. No file, no stage.
2. Humans decide at gates. Agents prepare, flag, and propose. A human always makes the build decision.
3. Skills and CLAUDE.md are advisory. Anything that must always hold needs a hook or a CI check behind it.
4. Hooks during build are fast and per-file. Approval hooks belong at deploy, not build (they block parallel sessions).
5. Evidence is literal tool output, not a summary.
6. Agent output always arrives as a PR. The agent can act up to the production gate, never past it.
7. Every incident becomes an eval. Every repeated mistake becomes a CLAUDE.md line.
8. Sequence: CLAUDE.md + tests → hooks + review → CI/CD + autonomous loops. Gates before acceleration.

## What the kit adds beyond the playbook
From the quality paper and the software-factory fieldbook (see the kit's docs/SOURCES.md):
risk tiers with protected routing (docs/RISK-TIERS.md) · project profile (docs/PROJECT-PROFILE.md) ·
glossary, invariants and ADRs · two fresh-context reviews with a validated report · scenario families and
mutation checks (skill `test-design`) · deep modules and boundaries (skill `codebase-design`, `ai/policy/boundaries.json`) ·
data-access profile (docs/DATA-ACCESS.md) · guardrails agents cannot edit · evals with repeats, clean, injection and
honesty cases · metrics with failures in the denominator · `/retro` · an optional factory controller (`ai/factory/`).
