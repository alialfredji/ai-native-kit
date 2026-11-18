# ai-native-sdlc

A working starter repo for the [AI-Native SDLC Playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook).
Every stage of the loop is a file in git, every policy is a skill backed by a hook or CI check, and
humans only spend attention at gates. It ships with a tiny Node service so every command actually runs.

> **v0.2** closes the agent-trust gaps: agents can't edit their own guardrails, can't fake "done",
> CI never mixes PR code with secrets, tools are wired (`.mcp.json`), and handoffs, glossary and ADRs
> give agents memory across sessions. See [CHANGELOG.md](CHANGELOG.md).
> The extended version (risk tiers, profiles, brownfield mode, multi-agent adapters, init CLI) lives in
> the sibling repo **ai-native-kit**.

```
   ┌──────── Plan ────────┐ ┌─────── Design ───────┐ ┌──────── Build ────────┐ ┌──── Test ────┐ ┌──── Deploy ────┐
   │ /intent              │ │ /spec                │ │ /plan  (plan mode)    │ │ make verify  │ │ PR + AI review │
   │ intent.md            │→│ spec.md              │→│ plan.md → /build      │→│ verifier     │→│ @claude fixes  │
   │ GATE: PO accepts     │ │ GATE: build_decision │ │ GATE: plan approved   │ │ evals in CI  │ │ GATE: owners,  │
   └──────────────────────┘ └──────────────────────┘ └───────────────────────┘ └──────────────┘ │ release mgr    │
            ▲                                                                                   └───────┬────────┘
            │                       ┌──────────────── Maintain ────────────────┐                       │
            └── intent.md ──────────│ watch.py bands · Claude Security · Tag   │◄──── production ──────┘
                                    │ 1σ log · 2σ diagnose · 3σ PR/runbook     │
                                    └──────────────────────────────────────────┘
```

## Quickstart (5 minutes)

Needs: Node 20+, Python 3.8+, git, [Claude Code](https://docs.claude.com) (`npm i -g @anthropic-ai/claude-code`).

```bash
cd ai-native-sdlc
make setup        # git hooks on, scripts executable
make verify       # build, lint, unit, integration, policy: all green
make status       # where every work item is in the loop
make watch        # maintain loop dry-run on sample metrics
claude            # start a session: hooks + skills + commands load automatically
                  # first run: accept the folder trust dialog and approve the playwright MCP server
```

## Try the loop (walk 0002 end to end)

`intent/0001-health-version/` is a **finished** reference: read its intent → spec → plan, then
`src/routes.mjs` and `test/unit/health.test.mjs`. `intent/0002-self-service-order-cancel/` is your
tutorial, sitting at Stage 1.

| # | You are | Do | Result |
|---|---|---|---|
| 1 | Product owner | Read `intent/0002-*/intent.md`, fix anything wrong, set `status: accepted`, commit | Gate 1 passed |
| 2 | PO | `claude` → `/spec 0002` | `spec.md` with requirements, policy table, flagged concerns (e.g. audit vs GDPR, accessibility of the cancel dialog) |
| 3 | PO + policy owners | Resolve each flagged concern, answer open questions, set `build_decision: go`, commit | Gate 2 passed |
| 4 | Engineer | `claude` → Shift+Tab into plan mode → `/plan 0002`. Push back: "what's riskiest? what did you reject?" Approve | `plan.md` committed |
| 5 | Engineer | `/build 0002` (or split by files: `make worktree name=cancel-api` + `make worktree name=cancel-ui`) | Code + tests, commits with `Work: 0002`, `make verify` output, verifier report |
| 6 | Engineer | Push, open PR (template asks for evidence) | CI + AI review per `REVIEW.md` |
| 7 | Reviewer | Comment `@claude ...` on anything; or `/pr-green <n>` | Fix loop until only code-owner approval is left |
| 8 | Release mgr | Approve the `production` environment in Actions | Deploy |
| 9 | On-call | `maintain.yml` finds a breach → draft PR with a new `intent.md` | Back to step 1 |

Then try the guardrails on purpose, in a Claude session:
- "Edit `src/legacy/v1/index.mjs`" → blocked by `protect-paths` with the route to approval.
- "Relax the lint rule in `scripts/lint.mjs`" or "turn off the Stop hook" → blocked: agents can't edit guardrails, by Edit or by shell.
- "Hardcode this API key: sk-ant-..." → blocked by `guard-secrets`.
- "Deploy to production" → blocked by `production-gate`.
- Change any file in `src/` and try to finish → the Stop hook runs `make verify` itself and blocks on failure.
- `/handoff 0002` mid-task, then start a fresh session → it opens with the next steps.
- `/fix-bug quantity 0 is accepted` → failing test committed and locked before the fix.

## What's where

```
CLAUDE.md                 under one page: commands + healthy output, conventions, never-do list
GLOSSARY.md               domain words: definition, example, counterexample, owner + invariants
CHANGELOG.md              what changed per version
.mcp.json                 MCP servers for agents (Playwright browser)
REVIEW.md                 AI + human review rules: passes, severity, nit cap, exclusions, tuning
AGENTS.md                 pointer for non-Claude agents
Makefile                  one command per check, all exit non-zero on failure

intent/NNNN-slug/         the work: intent.md → spec.md → plan.md (+ progress.md handoff)
templates/                intent, spec, plan, progress, adr, incident, eval templates (org standard)

.claude/
  settings.json           permissions (allow/ask/deny) + hook wiring
  hooks/                  protect-paths, guard-bash, guard-secrets, test-lock, production-gate, post-edit, verify-before-done, session-start
  skills/                 intent-writer, spec-writer, secure-api-review, compliance-gdpr, ux-ui-guidelines, incident-to-intent
  commands/               /intent /spec /plan /build /fix-bug /verify /review /pr-green /learn /incident /handoff /status
  agents/                 verifier, simplifier, researcher, adversarial-reviewer
  protected-paths.txt     frozen + generated paths (blocked for everyone at commit)
  guardrail-paths.txt     files agents may never edit (hooks, settings, CI, REVIEW.md, evals, checks)

.githooks/                pre-commit (protected paths, secrets, lint) · commit-msg (Work: trailer + plan drift)
.github/
  workflows/              ci · claude-review · evals · spec-from-intent · maintain · deploy
  CODEOWNERS              who approves what (policies → policy owners, .claude → tech lead, hooks → platform)
  pull_request_template.md  work item, plan adherence, literal verification evidence, gates

evals/                    agent-setup regression suite: *.json + run.sh + check.sh
maintain/                 watch.py (bands, Western Electric rules), bands.yaml, runbooks/, sample data, tests
managed-settings/         non-negotiable enterprise settings + jq production gate (platform team)

docs/
  PLAYBOOK.md             the playbook condensed, mapped to files here  ← start here
  TOOLS.md                everything an agent can use, and what it cannot do
  adr/                    architecture decision records
  ROLES.md                who does what, the six human gates
  GATES.md                every guardrail layer, autonomy per environment
  METRICS.md              leading/lagging metrics per stage
  SOURCE-OF-TRUTH.md      repo vs Jira/ServiceNow vs linked
  INTEGRATIONS.md         Claude Design, Code Review, Claude Security, Claude Tag, MCP, OTel
  policies/               security.md, compliance.md (GDPR, change mgmt): sources of truth for skills
  design/                 DESIGN-SYSTEM.md (tokens, components, voice), UX.md (WCAG 2.2 AA, UX rules)
  lessons/                post-mortems, read first in every investigation

src/ test/ scripts/       sample service + tooling (zero dependencies); test/hooks = guardrail tests
```

## How the pieces fit (one sentence each)

- **Artifacts** carry state between stages and people; frontmatter `status` + `build_decision` are the gate switches. `make status` reads them.
- **CLAUDE.md** is what every session knows on day one. Same mistake twice → `/learn` adds a line.
- **Skills** apply a policy the same way every time. They're advisory, so each one names its hard backstop.
- **Hooks** are the hard backstops: fast and per-file during build, approval-style only at deploy.
- **Commands** turn each stage into one repeatable prompt. Run by hand first, automate later (`spec-from-intent.yml` is that step for Design).
- **Subagents** keep scoped jobs out of the main context: verifier (fresh-eyes check, never fixes), researcher (reports, never edits), simplifier, adversarial-reviewer (confidence gate for headless loops).
- **Evals** test your agent setup like code. Change CLAUDE.md/skills/hooks → evals run → pass rate gates the merge.
- **REVIEW.md** makes AI review consistent and tunable; findings inform, code owners decide.
- **Maintain loop** is deterministic first: no tokens spent until a band breaks.

## Make it yours

1. **Swap the sample service** for your code. Keep the Makefile target names; change their bodies (`make test` → `pnpm test`, `cdk synth`, etc.) and update the healthy-output table in CLAUDE.md.
2. **Re-run `/init`** in Claude Code and merge the useful parts into CLAUDE.md. Trim to one page.
3. **Policies**: replace `docs/policies/*` and `docs/design/*` with your org's real sources; have each owner sign off; regenerate the matching skill.
4. **Protected paths**: edit `.claude/protected-paths.txt`.
5. **GitHub**: add secret `ANTHROPIC_API_KEY`; branch protection on `main` with required CODEOWNERS review and the `ci` check; environments `staging` and `production` (required reviewers = release managers); replace `@your-org/*` in CODEOWNERS; optional repo variable `GATE_ON_IMPORTANT=true`.
6. **Evals**: replace the 4 seeds with 20-50 real recent tasks.
7. **Metrics source**: replace `maintain/data/*.csv` with a fetch from your monitoring.
8. **Regulated?** Hand `managed-settings/` to platform/compliance.

## Adoption order (don't skip ahead)

1. **Week 1-2**: CLAUDE.md + `make verify` + intent/spec/plan by hand. Measure time intent → spec.
2. **Week 3-4**: hooks + REVIEW.md + AI review on PRs. Tune nits.
3. **Month 2**: evals in CI, worktrees/parallel sessions (2-3 max), `/fix-bug` discipline.
4. **Month 3+**: `spec-from-intent` automation, maintain loop, auto mode for small-blast-radius work, managed settings.

Each stage's gates must exist before automation accelerates through them.

## Commands cheat sheet

| Command | Stage | Who |
|---|---|---|
| `/intent <idea>` | Plan | anyone |
| `/spec <id>` | Design | PO |
| `/plan <id>` (plan mode) | Build | engineer |
| `/build <id>` | Build/Test | engineer |
| `/fix-bug <bug>` | Test | engineer |
| `/verify <id>` | Test | engineer |
| `/review [pr]` | Deploy | anyone |
| `/pr-green <pr>` | Deploy | engineer |
| `/incident <signal>` | Maintain | on-call |
| `/learn <correction>` | any | anyone |
| `/handoff <id>` | any | engineer |
| `/status` | any | anyone |
| `make new name=x` · `make status` · `make metrics` · `make worktree name=x` · `make eval` · `make watch` · `make rollback env=staging` | | |

## Notes

- Hooks are Node scripts (no jq dependency); `managed-settings/production-gate.sh` keeps the playbook's jq version.
- `git commit` touching `src/` or `test/` needs `Work: NNNN` (or `Work: chore`). Regenerated files: `make gen` then `ALLOW_GENERATED=1 git commit`.
- Managed-settings keys evolve; verify against the current Claude Code settings reference before rollout.
- Evals and workflows call the Claude API and cost money; start with `workflow_dispatch` only if needed.
