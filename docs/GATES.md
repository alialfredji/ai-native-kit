# Gates and guardrails map

Hooks can **allow**, **ask** or **block**. Every block explains itself and names the route to approval.

| Layer | Runs when | Speed | What | File |
|---|---|---|---|---|
| Claude PreToolUse | before each edit | ms | protected paths, secrets, locked test | `.claude/hooks/protect-paths.mjs`, `guard-secrets.mjs`, `test-lock.mjs` |
| Claude PreToolUse | before each edit | ms | guardrails (hooks, settings, CI, REVIEW.md, evals, check scripts) | `.claude/hooks/protect-paths.mjs` + `.claude/guardrail-paths.txt` |
| Claude PreToolUse | before each Bash | ms | shell writes to frozen/guardrail paths, `--no-verify`, hooksPath changes | `.claude/hooks/guard-bash.mjs` |
| Claude PreToolUse | before each Bash | ms | prod deploy needs `RELEASE_APPROVAL`; no push to main; no force push | `.claude/hooks/production-gate.mjs` |
| Claude PostToolUse | after each edit | <1s | format + lint the changed file only | `.claude/hooks/post-edit.mjs` |
| Claude Stop | before "done" | s | the hook RUNS `make verify` when the tree changed; agent can't forge a pass | `.claude/hooks/verify-before-done.mjs` + `scripts/verify-gate.mjs` |
| Permissions | every tool call | 0s | allow safe commands (no prompts in parallel sessions), ask for push/PR, deny secrets/curl | `.claude/settings.json` |
| git pre-commit | commit | s | protected paths, credentials, lint staged | `.githooks/pre-commit` |
| git commit-msg | commit | s | `Work:` trailer + plan adherence | `.githooks/commit-msg` |
| CI (untrusted zone) | PR | min | full verify, plan-drift, actions pinned to SHAs, guardrail-change warning. No secrets | `.github/workflows/ci.yml` |
| CI (trusted zone) | PR | min | AI triage and AI review check out the BASE branch, read the PR as data, read-only tools | `ci.yml` triage, `claude-review.yml` review |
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

## Trust zones in CI
| Job | Runs PR code? | Secrets | Config from |
|---|---|---|---|
| `ci/verify`, `ci/guardrail-changes` | yes | none, read-only token | PR |
| `ci/triage`, `claude-review/review` | no | API key | base branch |
| `claude-review/respond` (@claude) | yes | API key + write | PR, only for OWNER/MEMBER/COLLABORATOR comments on same-repo PRs |
| `evals` on PRs | yes (that's the point) | API key | PR, only after a maintainer adds `run-evals` |
All third-party actions are pinned to commit SHAs (`scripts/check-actions-pinned.mjs`).

## Hook test matrix (`make hooktest`, `test/hooks/hooks.test.mjs`)
| Case | Expected | Covered |
|---|---|---|
| Ordinary permitted action | runs | yes |
| Forbidden action | blocked before execution, with route to approval | yes |
| Malformed hook input | blocked (fail closed) | yes |
| Alternate route (Bash) to the same asset | blocked | yes (heuristic) |
| Agent edits its own hook/policy | blocked | yes |
| Missing hook executable / crash | Claude Code treats non-2 exits as non-blocking: CI + CODEOWNERS remain the backstop | documented |
| Another client or a human outside Claude | not covered by Claude hooks: git hooks + CI + branch protection | by design |
