# Gates and guardrails map

Hooks can **allow**, **ask** or **block**. Every block explains itself and names the route to approval.

| Layer | Runs when | Speed | What | File |
|---|---|---|---|---|
| Claude PreToolUse | before each edit | ms | protected paths, secrets, locked test | `.claude/hooks/protect-paths.mjs`, `guard-secrets.mjs`, `test-lock.mjs` |
| Claude PreToolUse | before each Bash | ms | prod deploy needs `RELEASE_APPROVAL`; no push to main; no force push | `.claude/hooks/production-gate.mjs` |
| Claude PostToolUse | after each edit | <1s | format + lint the changed file only | `.claude/hooks/post-edit.mjs` |
| Claude Stop | before "done" | 0s | changed code must have a fresh `make verify` | `.claude/hooks/verify-before-done.mjs` |
| Permissions | every tool call | 0s | allow safe commands (no prompts in parallel sessions), ask for push/PR, deny secrets/curl | `.claude/settings.json` |
| git pre-commit | commit | s | protected paths, credentials, lint staged | `.githooks/pre-commit` |
| git commit-msg | commit | s | `Work:` trailer + plan adherence | `.githooks/commit-msg` |
| CI | PR | min | full verify, plan-drift over all commits, AI triage on failure | `.github/workflows/ci.yml` |
| AI review | PR | min | REVIEW.md passes, severity tally, optional merge gate | `claude-review.yml` |
| Branch protection | merge | human | code-owner approval | `.github/CODEOWNERS` |
| Environment protection | prod deploy | human | release manager | `deploy.yml` `environment: production` |
| Managed settings | always | 0s | non-negotiable versions of the above, engineers can't disable | `managed-settings/` |

## Where approval hooks belong
Approval-style (ask/block for a human) hooks belong at **Deploy**, not Build. Prompts during build
block parallel sessions.

## Team vs non-negotiable
- Team hooks: `.claude/settings.json` in git. Changed by PR, reviewed by platform.
- Non-negotiable: managed settings (`allowManagedHooksOnly`). Changed by platform + compliance.

## Autonomy by environment
| Env | Agent may | Human |
|---|---|---|
| dev | free-running | none |
| staging | deploy after CI, run rehearsed runbooks | notified |
| production | prepare release (PR, changelog, artifacts) | release manager authorizes |

## The playbook's jq version of the production gate
See `managed-settings/production-gate.sh`.
