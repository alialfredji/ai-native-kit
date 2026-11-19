# Onboarding: getting a project, a team and its agents started

Some things here are the same in every project. Others only the people who own it can confirm.
The kit keeps the two apart:

| Layer | Examples | Who produces it |
|---|---|---|
| **Fixed code** | hooks, verify gate, risk classifier, review validator, confirm loop | the kit (same in every repo) |
| **Chosen at install** | profile, mode, stack, agents, CI, factory | you, with `ai-native init` flags |
| **Learned, then confirmed** | real commands, protected code, boundaries, domain words, rules that must hold, project facts, owners | the agent proposes with evidence → the team decides → code applies → the agent finishes |
| **Enforced** | protected paths, boundaries, risk routing, invariants with tests | fixed code reading what the team confirmed |

Nothing the agent learns is enforced until a person has accepted it.

## Path A: an existing project (about 1 hour of team time)

| # | Who | Do | Result |
|---|---|---|---|
| 1 | engineer | `ai-native init . --mode brownfield --stack <x> --agents claude[,codex,...]` then `make -f ai/ai.mk ai-setup` | kit installed; nothing of yours overwritten; conflicts in `.ai-native/incoming/` |
| 2 | agent | `claude` → `/onboard` (20-40 min, no product code changes) | `onboarding/findings.json` + `onboarding/review.html` |
| 3 | **team** | open `onboarding/review.html` in a browser: **Correct / Wrong / Needs fix** per card, answer the questions, add your name, **Download decisions** | `~/Downloads/onboarding-decisions.json` |
| 4 | **human** | `make -f ai/ai.mk ai-onboard-import && make -f ai/ai.mk ai-onboard-apply` (agents are blocked from these two) | policy, `ai/stack.mk`, glossary updated from what you accepted |
| 5 | agent | `/confirm` | answers, corrections and prose applied; invariant tests named; `onboarding/confirm-report.md` |
| 6 | anyone | `make -f ai/ai.mk ai-onboard-check` and `make -f ai/ai.mk ai-doctor` | `onboarding confirmed`, 0 FAIL |

Review tips: split the page by section across 2-3 people (product owner: questions and words;
tech lead: commands, boundaries, protected code). "High confidence" items can be accepted in bulk
after a skim. When unsure, choose **Needs fix** and write what you know. "Don't know" is fine:
the item stays visible as `UNKNOWN(owner: ...)`.

The agent always asks at least one **purpose** question (who uses this, for what, what hurts if it breaks)
and one **domain** question (rules, edge cases and words only experts know), even when the README seems to
answer them. Get those from the people who know the domain, not from whoever has time: they shape
everything the agents build afterwards.

## Path B: a new project (about 30 minutes of team time, then the skeleton)

| # | Who | Do |
|---|---|---|
| 1 | engineer | `ai-native init my-app --profile <x> --stack <x> --agents <x>` then `make setup` |
| 2 | agent | `/bootstrap <one line: what and for whom>`: mostly questions, plus proposed words, rules and commands |
| 3 | **team** | same review page as Path A, then `make -f ai/ai.mk ai-onboard-import && make -f ai/ai.mk ai-onboard-apply` |
| 4 | agent | `/confirm`, then the walking skeleton (thinnest end-to-end slice with green `make -f ai/ai.mk ai-verify`) |
| 5 | agent + team | first work item: `/brief` (tier A) or `/intent` (tier B/C) |

## Path C: joining a team that already uses the kit (first day)

| Role | Read (30 min) | Do once |
|---|---|---|
| Everyone | `AGENTS.md`, `docs/PROJECT-PROFILE.md`, `GLOSSARY.md`, `docs/RISK-TIERS.md` | `make setup`, `make -f ai/ai.mk ai-verify`, `make status` |
| Engineer | `docs/TOOLS.md`, `REVIEW.md` | a tier A change end to end: `/brief` → `/build` → `/review` → PR |
| Product owner | `docs/ROLES.md` | write one `intent.md` with `/intent`; decide one spec's `build_decision` |
| Tech lead | `docs/GATES.md`, `ai/policy/risk-routing.json` | run `/retro` on a recent PR; tune one routing rule |
| Platform | `docs/GATES.md`, `docs/DATA-ACCESS.md`, `managed-settings/` (regulated) | set branch protection, CODEOWNERS teams, `ANTHROPIC_API_KEY`; run `make -f ai/ai.mk ai-doctor` |

## Who does what

| You (the team) | The agent | The code |
|---|---|---|
| choose profile, mode, stack, agents | scan code, run real commands, cite file:line | install without overwriting |
| answer questions only people can answer | ask only what the code can't tell it, with a suggested answer | render the review page, validate evidence |
| accept, reject or correct every finding | mark observed vs inferred, give confidence | refuse stale or incomplete decisions |
| run import + apply (human-only) | never write the team's decisions, never edit policy | apply accepted structured findings, idempotently |
| fill in GitHub: secrets, branch protection, real team names | finish prose, corrections, invariant tests in `/confirm` | block "confirmed" until every item is done and no bare TODO is left |

## What lands where

| Finding kind | Lands in | Applied by |
|---|---|---|
| command | `ai/stack.mk` | code (after your accept) |
| protected_path | `ai/policy/protected-paths.txt` | code |
| boundary_rule | `ai/policy/boundaries.json` | code |
| routing_trigger | `ai/policy/risk-routing.json` | code |
| glossary_term, invariant | `GLOSSARY.md` | code (the agent adds the test) |
| profile_fact, answers | `docs/PROJECT-PROFILE.md` | agent in `/confirm` |
| architecture, instruction_merge | `AGENTS.md` | agent in `/confirm` |
| broken_command, hotspot, risk | `onboarding/` record only | informational |

## Later
- Big refactor or new team? `make -f ai/ai.mk ai-onboard-new-round`, then `/onboard` again. Old rounds stay in `onboarding/history/`.
- When an agent gets this project wrong, it's a missing glossary entry, rule or check. Run `/retro`.
- All of `onboarding/` is committed: it's the audit trail of what the team confirmed and when.
