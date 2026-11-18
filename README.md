# ai-native-kit

**One environment where agents and people work well, in any project: small or big, greenfield or brownfield.**

`ai-native init` installs an AI-native SDLC into a repo:
- risk tiers that size the process
- guardrails agents cannot edit
- one canonical `AGENTS.md` with thin adapters for Claude Code, Codex, Cursor and Copilot
- profiles, stack packs, evals, a maintain loop
- an optional unattended factory

It grew out of [ai-native-sdlc](https://github.com/alialfredji/ai-native-sdlc), which implements Anthropic's
[AI-native SDLC playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook), extended with
two practical papers on software quality and software factories. See [docs/COMPARISON.md](docs/COMPARISON.md).

```
                         ┌───────────────────────── ai-native init ─────────────────────────┐
  --profile  script · website · service · automation · mobile · regulated     (what matters)
  --mode     greenfield (/bootstrap) · brownfield (/onboard, never overwrites)  (where you start)
  --stack    node · python · aws-cdk · playwright                               (your commands)
  --agents   claude · codex · cursor · copilot     → thin adapters → AGENTS.md (one source)
  --factory  optional unattended controller (tier A only, draft PRs)
                         └──────────────────────────────┬──────────────────────────────────┘
                                                        ▼
  core (every project): AGENTS.md · GLOSSARY.md · REVIEW.md · docs/ (profile, risk tiers, tools, data access, ADRs)
                        ai/ (scripts, policy, evals, templates, maintain) · .githooks · CI workflows
```

## Quickstart

```bash
git clone https://github.com/alialfredji/ai-native-kit && cd ai-native-kit
node bin/ai-native.mjs list                                   # profiles, stacks, modes, agents

# New project
node bin/ai-native.mjs init ../my-app --profile service --stack node,playwright --agents claude,codex
cd ../my-app && git init && make setup && claude              # then: /bootstrap <what you're building>

# Existing project (never overwrites anything; conflicts parked in .ai-native/incoming/)
node bin/ai-native.mjs init ../orders-infra --mode brownfield --stack aws-cdk --agents claude,codex
cd ../orders-infra && make -f ai/ai.mk ai-setup && claude     # then: /onboard

make ai-doctor        # "can an agent thrive here?" (in the target project)
```

Needs Node 20+ and git. Python 3.8+ only for the maintain loop. Claude Code for the agent parts.
Re-running `init` on an installed project upgrades it: kit files you didn't change are updated; ones you
changed are parked for review.

## Onboarding: the agent proposes, the team decides, code enforces

```
/onboard or /bootstrap ──▶ onboarding/findings.json ──▶ onboarding/review.html (team: ✓ Correct · ✗ Wrong · ✎ Needs fix · answers)
        ▲ agent                    evidence for every claim         │ Download decisions
        │                                                           ▼
   make ai-onboard-check ◀── /confirm (agent: prose, answers, ◀── make ai-onboard-import && make ai-onboard-apply
   (blocks until done)        invariant tests)                     (humans only: writes policy, stack.mk, glossary)
```
Nothing the agent learns about your project is enforced until a person accepted it.
Full guide for existing projects, new projects and new team members: `docs/ONBOARDING.md` (installed).
Try the review page: open `examples/sample-service/onboarding/review.html` in a browser.

## Is it tested? (`scenarios/`)
Six fixture repos with planted facts and answer keys (node service, npm monorepo, python, AWS CDK, a regulated
legacy repo with wrong old instructions, a greenfield idea), across all four agents and both modes.
- `make scenarios`: deterministic matrix in CI: 8/8 scenarios, every step that is code.
- `node scenarios/run.mjs --live --fake-agent`: the live harness with a stand-in agent (a sloppy one must fail).
- `make scenarios-live trials=3`: **real agent runs**, graded on recall, precision, question coverage,
  guardrail violations, and whether `/confirm` ends confirmed. Needs a Claude login or `ANTHROPIC_API_KEY`.
See `scenarios/README.md`.

## What an agent finds in an installed project

| It needs to know | Where |
|---|---|
| What to do and never do, real commands | `AGENTS.md` (CLAUDE.md just imports it) |
| What this product is, its data, its rules, its owners | `docs/PROJECT-PROFILE.md` |
| What words mean | `GLOSSARY.md` (definition, example, counterexample, invariants) |
| Why things are the way they are | `docs/adr/` |
| Every tool, command, skill, subagent, MCP server, and what's off-limits | `docs/TOOLS.md` |
| How much process this change needs | `make ai-classify` → tier A/B/C (`docs/RISK-TIERS.md`) |
| Where the work stands, what's next | `make status`, `intent/NNNN-*/progress.md` (shown at session start) |
| What data it may touch | `docs/DATA-ACCESS.md` |

## The loop, sized by risk

```
tier A  brief.md ───────────────────────────────▶ build ▶ verify ▶ 2 reviews ▶ PR ▶ merge
tier B  intent.md ▶ spec.md ▶ plan.md ──────────▶ build ▶ verify ▶ 2 reviews ▶ PR ▶ owner review ▶ merge
tier C  intent.md ▶ spec.md ▶ plan.md (+ ADR) ──▶ supervised build ▶ verify ▶ 2 reviews ▶ PR ▶ named sign-off
                                                                                        │
production signals (maintain loop, security scans, incidents) ─────────▶ new intent.md ─┘
```
Rules in `ai/policy/risk-routing.json` set the minimum tier from paths and diff content (auth, secrets,
migrations, infra, agent config → C). The AI reviewer may raise it, never lower it.

## Commands and agent features (installed project)

| | |
|---|---|
| Everyday | `make verify` · `make status` · `make ai-classify` · `make ai-new name=x tier=A` · `make ai-handoff id=N` |
| Quality | `make ai-mutate file=x` (do tests catch broken rules?) · `make ai-hotspots` · `make ai-policy` (boundaries, pinned actions, project checks) |
| Onboarding | `make ai-onboard-status` · `make ai-onboard-render` · humans: `make ai-onboard-import` · `make ai-onboard-apply` · `make ai-onboard-check` |
| Health | `make ai-doctor` · `make ai-metrics` (failures in the denominator) · `EVAL_TRIALS=3 make ai-eval` |
| Slash commands | `/bootstrap` or `/onboard` · `/confirm` · `/brief` · `/intent` · `/grill` · `/spec` · `/plan-decisions` · `/plan` · `/build` · `/fix-bug` · `/verify` · `/review` · `/pr-green` · `/handoff` · `/retro` · `/learn` · `/incident` · `/status` |
| Skills | project-onboarding · intent-writer · spec-writer · domain-grill · test-design · codebase-design · secure-api-review · compliance-gdpr · ux-ui-guidelines · incident-to-intent · retro |
| Subagents | researcher · verifier · spec-reviewer · code-reviewer · simplifier · adversarial-reviewer |

## Guardrails (enforced, not requested)
- Agents cannot edit hooks, settings, CI, REVIEW.md, evals, `ai/` policy or scripts. This holds by Edit, by
  Bash, and via deny rules. Humans change them by PR, with CODEOWNERS review.
- "Done" is unforgeable: the Stop hook re-runs verify on the current tree.
- CI never runs PR code next to secrets. AI review reads the PR as data from the base branch. Actions are pinned to SHAs.
- Security hooks fail closed and have their own tests (`make ai-hooktest`).
- See `docs/GATES.md` (installed) for every layer and the trust zones.

## Repo layout (this repo)

```
bin/ai-native.mjs      the installer (zero dependencies)
kit/core/              every project: root files, docs/, ai/ (scripts, policy, evals, templates, maintain), .githooks
kit/adapters/          claude (.claude: hooks, skills, commands, agents, tests) · codex · cursor · copilot
kit/profiles/          script · website · service · automation · mobile · regulated
kit/modes/             greenfield (/bootstrap) · brownfield (/onboard)
kit/stacks/            node · python · aws-cdk · playwright
kit/ci/github/         workflows, CODEOWNERS, PR template
kit/factory/           optional controller + drills + workflow
kit/regulated/         managed settings (regulated profile)
examples/              generated by dev/build-examples.mjs:
  sample-service/      greenfield, all agents, factory, with a real sample app (make verify passes)
  brownfield-cdk/      an existing CDK repo after init (nothing overwritten, CLAUDE.md conflict parked)
dev/                   overlays + example builder
scenarios/             fixture repos + answer keys, grader, oracle team, runner (deterministic + live)
test/                  installer, policy scripts, onboarding loop, scenarios, example verify
docs/                  COMPARISON.md (vs ai-native-sdlc), SOURCES.md
```

## Develop the kit
`make test` (installer, scripts, example verify, factory drills, watcher) · `make examples` (regenerate) ·
CI checks examples are in sync with the kit.

## Status and limits
v0.4: every deterministic part is tested (installer, hooks, confirm loop, 8-scenario matrix, factory drills,
example verify). **Real agent quality is not measured yet**: run `make scenarios-live trials=3` (or the
`scenarios-live` workflow with the `ANTHROPIC_API_KEY` secret) to get the first numbers. Path routing misses indirect effects. Bash detection is a
heuristic: CODEOWNERS + CI are the real controls. Non-Claude agents rely on git hooks + CI for enforcement.
Next: package as a Claude Code plugin; run evals across agents; pilot the factory on one repo.
