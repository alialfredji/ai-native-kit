# ai-native-sdlc vs ai-native-kit

`ai-native-sdlc` (v0.2) is one opinionated repo that implements Anthropic's AI-native SDLC playbook.
`ai-native-kit` (v0.3+) starts from the same code (shared git history up to v0.2) and turns it into an
installer for any project, adding what the two reading papers argue for.

## In one line each
- **sdlc**: "Here is what the playbook looks like when it runs." Great to read and copy.
- **kit**: "Put this into any repo, small or big, new or old, for any agent, sized to the risk."

## What changes when you apply the papers

| Area | ai-native-sdlc | ai-native-kit | Why (source) |
|---|---|---|---|
| Process size | intent → spec → plan for every change | **Risk tiers**: A = one brief; B = full chain; C = full chain + owner sign-off, never unattended. Rules set the minimum, AI may only raise | Quality paper §2, §8.3; fieldbook risk routing |
| Project facts | implicit in README | **Project profile**: journeys, data, boundaries, invariants, owners; `TODO(profile)` for unknowns | Quality paper starter kit §2 |
| Kinds of project | one Node service | **6 profiles** (script, website, service, automation, mobile, regulated) shift checks and included parts | Quality paper §2 profiles |
| Existing repos | not covered | **Brownfield mode**: never overwrites, parks conflicts, `/onboard` maps code, hotspots, characterisation plan | Fieldbook module 4 |
| Agents | Claude only (+ AGENTS.md pointer) | **One canonical AGENTS.md**, thin adapters for Claude, Codex, Cursor, Copilot; doctor checks they point to it | Fieldbook §11 "one canonical policy, thin adapters" |
| Stacks | hard-coded Node scripts | **Stack packs**: node, python, aws-cdk, playwright (MCP); commands in `ai/stack.mk` | |
| Domain meaning | GLOSSARY.md (v0.2) | + `/grill` and `domain-grill` skill: one question at a time, example + counterexample, invariants | Fieldbook module 1 |
| Planning | single-session plan | + **decision map** for multi-session work; handoff files | Fieldbook module 2; Anthropic long-running harness |
| Review | one REVIEW.md pass list | **Two fresh-context reviewers** (spec, engineering), JSON report validated: bound to the commit, incomplete = fail, required checks can't be dropped, zero findings allowed | Quality paper §8; fieldbook module 3 |
| Tests | unit + integration | + **scenario families** (unauthorized, interrupted, repeated...), tests from criteria before code, **mutation check** (`make ai-mutate`) | Quality paper §6; fieldbook module 5 |
| Code design | not covered | **codebase-design** skill (deep modules, seams, characterisation), **boundary rules** enforced (`check-boundaries`) | Fieldbook module 4 |
| Data access | "never read .env" | **Data-access profile**: three distinct requirements, routes data can take, fake-secret verification | Quality paper §7 |
| Evals | 4 task evals, 1 run | + **trials**, **forbidden actions scored separately**, clean-review, injection, ask-don't-guess and honesty cases, CLI version + cost recorded | Quality paper §11; Anthropic eval guidance |
| Metrics | git timings | + **denominators with failures**: accepted-result rate, human minutes and cost per accepted change | Fieldbook §12 |
| Improvement | `/learn` | + **`/retro`**: ≤3 smallest lasting fixes, mechanical over prose, owner chooses | Fieldbook module 3, AI Hero retro skill |
| Automation | scripts calling `claude -p` | + **factory controller**: state machine, budgets, timeout, max 2 repairs, idempotent jobs, stop switch, drills; build and publish split | Fieldbook module 6; Stripe Minions |
| Upgrades | copy by hand | `ai-native init` again = upgrade: kit files you didn't touch update, ones you changed are parked | |

## What stays the same
The six-stage loop, artifacts in git, human gates, guardrails agents can't edit, the Stop-hook verify gate,
CI trust split, pinned actions, the maintain loop, managed settings for regulated teams.

## Which one should I use?
- Teaching, a talk, or reading how the playbook fits together: **ai-native-sdlc**.
- Putting it into a real repo (yours or a team's), especially brownfield or non-Node: **ai-native-kit**.

## Honest limits (both)
- Not yet run end-to-end with live agents in your CI; hook tests, drills and the example's verify are tested.
- Path-based routing misses indirect effects; the AI reviewer and humans stay in the loop.
- Bash write detection is a heuristic. The real control is CODEOWNERS + CI evaluated from the base branch.
- Codex/Cursor/Copilot do not run Claude hooks; git hooks and CI carry enforcement for them.
- Managed-settings keys and action versions change: re-verify before rollout.
