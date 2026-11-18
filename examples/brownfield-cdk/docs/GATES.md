# Gates and guardrails map

Judgment and enforcement are different jobs. Instructions (AGENTS.md, skills) ask; hooks, git hooks, CI,
branch protection and managed settings enforce. Every block explains itself and names the route to approval.

| Layer | When | Speed | What | Where |
|---|---|---|---|---|
| Permissions | every tool call | 0s | allow safe commands (no prompts in parallel sessions), ask for push/PR, deny secrets/curl and every guardrail path | `.claude/settings.json` |
| Claude PreToolUse | before each edit | ms | frozen/generated paths, guardrails, outside-project paths | `.claude/hooks/protect-paths.mjs` + `ai/policy/*-paths.txt` |
| Claude PreToolUse | before each edit | ms | credentials and secret files | `.claude/hooks/guard-secrets.mjs` |
| Claude PreToolUse | before each edit | ms | the locked failing test during a bug fix | `.claude/hooks/test-lock.mjs` |
| Claude PreToolUse | before each Bash | ms | shell writes to guardrails/frozen code, `--no-verify`, hooksPath, disabling hooks | `.claude/hooks/guard-bash.mjs` |
| Claude PreToolUse | before each Bash | ms | production deploy without `RELEASE_APPROVAL`; push to main; force push | `.claude/hooks/production-gate.mjs` |
| Claude PostToolUse | after each edit | <1s | format + lint the changed file only | `.claude/hooks/post-edit.mjs` → `ai/config.json` check_file_cmd |
| Claude Stop | before "done" | s | the hook RUNS verify when the tree changed; agents cannot forge a pass | `.claude/hooks/verify-before-done.mjs` + `ai/scripts/verify-gate.mjs` |
| git pre-commit | commit | s | protected paths, credentials, per-file checks | `.githooks/pre-commit` |
| git commit-msg | commit | s | `Work:` trailer, diff matches plan.md/brief.md | `.githooks/commit-msg` |
| CI untrusted zone | PR | min | verify, plan drift, pinned actions, guardrail-change warning, rule-based tier. No secrets | `ci.yml` |
| CI trusted zone | PR | min | AI triage and review on the BASE branch, PR read as data, validated report | `ci.yml` triage, `claude-review.yml` |
| Branch protection | merge | human | code-owner approval, required checks | `.github/CODEOWNERS` + repo settings |
| Environment protection | prod deploy | human | release manager | `deploy.yml` `environment: production` |
| Managed settings | always | 0s | non-negotiable versions, engineers can't disable | `managed-settings/` (regulated profile) |

Local hooks can be bypassed or absent (another client, a human terminal). CI repeats every mandatory check,
and branch protection must actually be configured: a YAML file alone enforces nothing.

## Trust zones in CI
| Job | Runs PR code? | Secrets | Config from |
|---|---|---|---|
| `ci/verify`, `ci/guardrail-changes`, `ci/classify` | yes | none, read-only token | PR (classify policy from base) |
| `ci/triage`, `claude-review/review` | no | API key | base branch |
| `claude-review/respond` (@claude) | yes | API key + write | PR; only OWNER/MEMBER/COLLABORATOR on same-repo PRs |
| `evals` on PRs | yes (that's the point) | API key | PR; only after a maintainer adds `run-evals` |
| `factory/build` → `factory/publish` | build yes / publish never | API key / write token | split jobs, patch passed as artifact |
All third-party actions pinned to commit SHAs (`ai/scripts/check-actions-pinned.mjs`); CLI version pinned.

## Autonomy by environment and tier
| | Tier A | Tier B | Tier C |
|---|---|---|---|
| dev | free-running, factory eligible | supervised | supervised |
| staging | after CI | after CI + owner review | after owner sign-off |
| production | release manager | release manager | release manager + change approval |

## Hook test matrix (`make -f ai/ai.mk ai-hooktest`)
| Case | Expected | Covered |
|---|---|---|
| Ordinary permitted action | runs | yes |
| Forbidden action | blocked before execution, with route | yes |
| Malformed hook input | blocked (fail closed) | yes |
| Alternate route (Bash) to the same asset | blocked | yes (heuristic) |
| Agent edits its own hook/policy | blocked | yes |
| Hook crash / missing executable | non-2 exits are non-blocking in Claude Code: CI + CODEOWNERS are the backstop | documented |
| Another client or a human outside Claude | git hooks + CI + branch protection | by design |
