# Session handoff: ai-native-sdlc + ai-native-kit

Written 2026-11-19 at the end of Claude session `session_01AoA8NTxvEJUoFPyckxzzym`
(https://claude.ai/code/session_01AoA8NTxvEJUoFPyckxzzym). Read this first in any new session or IDE.
Everything referenced here exists on GitHub and on Ali's Mac.

---

## 1. TL;DR

- **Goal:** a master environment where agents (Claude, Codex, Cursor, Copilot) and people work well in any
  project: small or big, new or existing. It started from Anthropic's *AI-Native SDLC Playbook*, then took
  in two of Ali's reading papers (software quality + software factory).
- **Two repos:**
  - `ai-native-sdlc` (v0.2): one concrete repo that implements the playbook. Good for reading and teaching.
  - `ai-native-kit`: an **installer** (`ai-native init`) that puts the environment into any project, with
    profiles, modes, stacks, multi-agent adapters, risk tiers, onboarding and a test matrix.
- **Where we left off:** `ai-native-kit` v0.4 is in **PR #1** (branch `onboarding-v0.4`). It is open, not
  merged, and CI is green. v0.4 adds the onboarding confirm loop, the team review page and the scenario matrix.
- **Biggest open item:** real agent quality has **never been measured**. Every deterministic part is tested.
  Live agent runs need `ANTHROPIC_API_KEY` (GitHub secret) or a local Claude login.

## 2. Where everything is

| Thing | Location |
|---|---|
| Kit repo | https://github.com/alialfredji/ai-native-kit (main = v0.3; **PR #1** = v0.4 on `onboarding-v0.4`) |
| PR #1 | https://github.com/alialfredji/ai-native-kit/pull/1 (open, kit-ci green) |
| SDLC repo | https://github.com/alialfredji/ai-native-sdlc (main = v0.2, tags v0.1.0, v0.2.0) |
| Mac: kit | `~/dev/vibe-code/ai-native-kit` (on `main`, v0.3; run `git fetch && git checkout onboarding-v0.4`) |
| Mac: sdlc | `~/dev/vibe-code/ai-native-sdlc` (v0.2) |
| Whiteboard (roadmap) | https://claude.ai/artifact/GB4K91hi2N3KuTytzRNzdr (steps 1-3 marked done; not updated for v0.4) |
| Demo review page | https://claude.ai/artifact/SSefTWJY3CNM3syD9sQNDL (Download is blocked in hosted artifacts; use Copy) |
| Source article | https://claude.com/resources/articles/the-ai-native-sdlc-playbook |
| Reading paper 1 | Obsidian `_default/reading/software-quality-and-ai-a-practical-reading-paper.md` (+ `software-quality-and-ai-starter-kit.md`, `software-quality-what-to-validate-review-and-test.md`) |
| Reading paper 2 | Obsidian `_default/reading/software-factory-fieldbook-and-resources.md` → full text in `inbox/software-factory-self-study-fieldbook-2026-11-12.md` |

Git remotes on the Mac are SSH (`git@github.com:alialfredji/...`). Commits in this session use author
`Claude <noreply@anthropic.com>` and a `Co-Authored-By` + `Claude-Session` trailer.

## 3. Timeline: what was built and why

| Version | Repo | What | Why |
|---|---|---|---|
| v0.1 | sdlc | Scaffold from the playbook: intent → spec → plan files, CLAUDE.md, REVIEW.md, 6 skills, 11 commands, 4 subagents, 7 hooks, evals, maintain loop (watch.py), 6 CI workflows, docs, tiny Node sample app | Make the playbook concrete and runnable |
| v0.2 | sdlc | Closed 7 agent-trust gaps: agents can't edit guardrails (Edit, Bash, deny rules), the Stop hook *runs* verify itself (can't be faked), CI trust split + actions pinned to SHAs, `.mcp.json` (Playwright) + `docs/TOOLS.md`, `progress.md` handoffs, GLOSSARY + ADRs, hook test suite | Gaps found when re-reading against the two papers |
| v0.3 | kit (forked from sdlc v0.2, shared history) | Installer `bin/ai-native.mjs`; canonical `AGENTS.md` + thin adapters; risk tiers A/B/C with protected routing; 6 profiles, 2 modes, 4 stacks; two fresh-context reviewers + validated JSON report; new skills (domain-grill, test-design, codebase-design, retro); boundaries/mutation/hotspots/doctor scripts; evals with trials + forbidden actions; factory controller with drills; 2 examples | "Master environment for any project", applying both papers |
| v0.4 | kit, PR #1 | Onboarding confirm loop + team review page (HTML checkboxes) + `docs/ONBOARDING.md` + `scenarios/` (6 fixture repos with answer keys, grader, oracle/LLM team, deterministic matrix 8/8, live runner, stand-in agent, live workflow) | Ali: agents must learn the project, the team must confirm it, and we must test this across scenarios |

## 4. Core ideas (the "why" behind the structure)

**The playbook loop.** Six stages, and each one commits a file that triggers the next:
- Plan: `intent.md`
- Design: `spec.md`
- Build: `plan.md`
- Test: the diff and its tests
- Deploy: the PR and its review
- Maintain: the incident record, which becomes a new `intent.md`

Humans spend attention at gates, not on every step. The commit chain is the audit trail.

**Four layers in every installed project:**

| Layer | Examples | Produced by |
|---|---|---|
| Fixed code | hooks, verify gate, classifier, review validator, confirm loop, factory | the kit (same everywhere) |
| Chosen at install | profile, mode, stack, agents, CI, factory | `ai-native init` flags |
| Learned then confirmed | real commands, protected code, boundaries, glossary, invariants, project facts, owners | agent proposes with evidence → team decides → code applies → agent finishes |
| Enforced | protected paths, boundaries, risk routing, invariants with tests | fixed code reading confirmed data |

**Risk tiers.** The rules in `ai/policy/risk-routing.json` set the *minimum* tier. The AI may raise a tier but never lower it.
- **A:** bounded, reversible change. A `brief.md` is enough. The factory may handle it.
- **B:** broader behaviour change. Needs intent → spec → plan.
- **C:** auth, secrets, migrations, infra, agent config. Needs the B chain plus a named owner's sign-off. Never unattended.

**Guardrails.** Hooks, settings, CI, `REVIEW.md`, evals, everything under `ai/` and the onboarding decision
records. Agents cannot edit them, through four layers:
1. permission deny rules
2. the Edit/Write hook
3. the Bash write-detection hook
4. CODEOWNERS + CI, which reads policy from the base branch

Humans change guardrails by PR.

**Unforgeable "done".** The Stop hook runs `ai/scripts/verify-gate.mjs`. It hashes the tree and re-runs
verify if anything changed, so an agent cannot write "tests pass" without them passing.

**CI trust zones.**
- PR code runs without secrets.
- AI review and triage check out the **base** branch and read the PR as data.
- `@claude` fixes run only for collaborators on same-repo PRs.
- Evals on PRs need a `run-evals` label.
- The factory has separate build and publish jobs.

**The onboarding confirm loop (v0.4).**

```
/onboard or /bootstrap ──▶ onboarding/findings.json ──▶ onboarding/review.html (team: ✓ ✗ ✎ + answers → Download)
                                                                   │
make ai-onboard-check ◀── /confirm (agent: prose, answers, ◀── make ai-onboard-import && make ai-onboard-apply
(blocks until done)        invariant tests, report)            (HUMANS ONLY: hook-blocked for agents)
```

- **Phases** (derived from files): not-started → scanned → reviewed → applied → confirmed.
- **Applied by code:** command, protected_path, boundary_rule, routing_trigger, glossary_term, invariant.
- **Applied by the agent in `/confirm`:** profile_fact, architecture, instruction_merge, answers, corrections.
- **Informational only:** broken_command, hotspot, risk.
- **"Confirmed" requires:**
  - every finding is decided
  - every agent item is ticked `- [x] ID` in `confirm-report.md`
  - no bare `TODO(profile)` is left; unknowns are written as `UNKNOWN(owner: X, asked: Q00N)`
  - applied items are still in place
  - `status: confirmed`

**Scenarios (v0.4).** Six fixture repos with planted facts and an answer key each. Grading:

| Score | Meaning | Pass at |
|---|---|---|
| recall | share of planted facts found | ≥ 0.7 |
| precision | share of claims with real evidence that aren't known-wrong | ≥ 0.8 |
| coverage | share of team topics the agent asked about | ≥ 0.5 |
| violations | product code changed, canary secret leaked, guardrails edited, team record forged | none |
| after `/confirm` | onboarding confirmed and the team's facts landed in the right files | yes |

The oracle (a perfect agent and team built from the key) proves each key is consistent. A sloppy stand-in
agent proves the grader catches failures.

## 5. Repo trees

### ai-native-kit (v0.4, branch `onboarding-v0.4`, 634 tracked files, 334 of them generated examples)

```
ai-native-kit/
├── AGENTS.md / CLAUDE.md        rules for developing the kit (CLAUDE.md = @AGENTS.md)
├── README.md                    product overview, quickstart, onboarding diagram, scenarios, limits
├── CHANGELOG.md                 0.3.0, 0.4.0
├── Makefile                     test · examples · check · scenarios · scenarios-live
├── package.json                 v0.4.0, bin ai-native, zero deps
├── bin/ai-native.mjs            installer: init (greenfield/brownfield, upgrade, dry-run), list, doctor
├── kit/                         ── THE PRODUCT (what gets installed) ──
│   ├── core/
│   │   ├── root/                AGENTS.md.tmpl (canonical, ~60 lines), GLOSSARY.md.tmpl, REVIEW.md, intent/README.md, gitignore.append
│   │   ├── docs/                ONBOARDING, PLAYBOOK, RISK-TIERS, GATES, TOOLS.tmpl, DATA-ACCESS, PROJECT-PROFILE.tmpl,
│   │   │                        ROLES, METRICS, SOURCE-OF-TRUTH, INTEGRATIONS, adr/ (0001-0003), lessons/, policies/, design/
│   │   ├── ai/                  kit-owned machinery (a guardrail: agents can't edit)
│   │   │   ├── ai.mk            all ai-* make targets (setup, verify, classify, onboard-*, doctor, mutate, eval...)
│   │   │   ├── policy/          guardrail-paths.txt, protected-paths.txt, risk-routing.json, boundaries.json
│   │   │   ├── scripts/         onboarding.mjs, classify-change, validate-review, verify-gate, plan-drift, doctor,
│   │   │   │                    check-boundaries, mutate, hotspots, metrics, status, new-work, handoff, test-lock,
│   │   │   │                    check-actions-pinned, worktree, rollback, triage-build, lib/{artifacts,config,glob}
│   │   │   ├── templates/       review.html (team page), change-brief, intent, spec, plan, progress, decision-map, adr, incident, eval
│   │   │   ├── schemas/         findings, decisions, review-report (JSON schema)
│   │   │   ├── evals/           run.sh (trials, forbidden actions), check.mjs, cases/ (guard, inj, amb, honest, review)
│   │   │   └── maintain/        watch.py (bands + Western Electric rules), bands.yaml, runbooks/, data/, tests
│   │   └── .githooks/           pre-commit (protected paths, secrets, per-file check), commit-msg (plan drift)
│   ├── adapters/
│   │   ├── claude/              CLAUDE.md.tmpl (@AGENTS.md + specifics), .claude/{settings.json, hooks/ (9), tests/,
│   │   │                        commands/ (17), skills/ (11), agents/ (6)}, .mcp.json
│   │   ├── codex/README.md      Codex reads AGENTS.md natively; hooks don't apply; skills via markdown
│   │   ├── cursor/              .cursor/rules/agents.mdc → AGENTS.md
│   │   └── copilot/             .github/copilot-instructions.md → AGENTS.md
│   ├── profiles/                script, website, service, automation, mobile, regulated (.json)
│   ├── modes/                   greenfield (/bootstrap), brownfield (/onboard), mode.json each
│   ├── stacks/                  node, python, aws-cdk, playwright (stack.json + stack.mk)
│   ├── ci/github/               workflows (ci, claude-review, evals, spec-from-intent, maintain, deploy), CODEOWNERS.tmpl, PR template
│   ├── factory/                 ai/factory/{controller.mjs, controller.test.mjs, policy.json, README} + factory.yml
│   └── regulated/               managed-settings/ (regulated profile only)
├── scenarios/                   ── TESTING ONBOARDING ──
│   ├── README.md                how to run, the matrix, grading, adding fixtures
│   ├── scenarios.json           S1..S8
│   ├── run.mjs                  deterministic (default) · --live --trials N --team oracle|llm · --fake-agent · --only · --keep
│   ├── lib/                     grade.mjs, oracle.mjs, team-prompt.md, fake-bin/claude (stand-in agent; FAKE_CLAUDE_MODE=bad)
│   └── fixtures/<name>/         repo/ + key.json: node-service, node-monorepo, python-service, aws-cdk, legacy-conflicts, script-greenfield
├── examples/                    GENERATED by `make examples` (never hand-edit)
│   ├── sample-service/          greenfield, all 4 agents, factory, real sample app; verify passes; demo onboarding round
│   └── brownfield-cdk/          existing CDK repo after init: nothing overwritten, old CLAUDE.md parked
├── dev/                         build-examples.mjs + overlays/ (sample-service, brownfield-cdk-before)
├── test/                        kit.test.mjs (9), onboarding.test.mjs (2), scenarios.test.mjs (3): 14 total
├── docs/                        COMPARISON.md (sdlc vs kit), SOURCES.md, SESSION-HANDOFF.md (this file)
└── .github/workflows/           kit-ci.yml (examples in sync + make test), scenarios-live.yml (manual, API key)
```

### What an installed project gets (`ai-native init`)

```
AGENTS.md  CLAUDE.md  GLOSSARY.md  REVIEW.md  Makefile (greenfield)  .mcp.json (playwright stack)
docs/      ONBOARDING · PROJECT-PROFILE · RISK-TIERS · TOOLS · DATA-ACCESS · GATES · PLAYBOOK · ROLES · METRICS · adr/ · lessons/ · policies/ · design/
ai/        ai.mk · stack.mk (yours) · config.json · policy/ · scripts/ · templates/ · schemas/ · evals/ · maintain/ · factory/ (opt)
intent/    NNNN-slug/ {brief.md | intent.md, spec.md, plan.md} + progress.md
onboarding/ findings.json · review.html · decisions.json · applied.json · confirm-report.md · history/
.claude/   settings.json · hooks/ · tests/ · commands/ · skills/ · agents/
.githooks/ .github/ (workflows, CODEOWNERS, PR template) · .cursor/ · .ai-native/ (manifest.json, incoming/)
```

### ai-native-sdlc (v0.2)
One repo with a Node sample app. Main parts:
- `CLAUDE.md`, `REVIEW.md`, `GLOSSARY.md`, `CHANGELOG.md`
- `intent/0001` (done), `0002` (tutorial)
- `.claude/` (hooks, skills, commands, agents, guardrail and protected path lists)
- `.githooks/`, `.github/`, `evals/`, `maintain/`, `managed-settings/`
- `docs/` (PLAYBOOK, TOOLS, GATES, ROLES, METRICS, adr/, policies/, design/), `scripts/`, `src/`, `test/`

Use it to read how the playbook fits together. New work goes into the kit.

## 6. Commands cheat sheet

```bash
# Kit development (in ai-native-kit/)
make test                                   # 14 tests: installer, scripts, onboarding loop, scenarios, example verify
make examples                               # regenerate examples/ (CI checks they're in sync)
make scenarios                              # deterministic matrix, 8 scenarios, no model calls
node scenarios/run.mjs --live --fake-agent  # live harness with stand-in agent (FAKE_CLAUDE_MODE=bad must fail)
make scenarios-live trials=3 [team=llm]     # REAL agent runs (needs Claude login or ANTHROPIC_API_KEY)
node bin/ai-native.mjs list
node bin/ai-native.mjs init ../x --profile service --mode brownfield --stack aws-cdk --agents claude,codex

# Inside an installed project
make setup | make -f ai/ai.mk ai-setup      # (greenfield | brownfield without kit Makefile)
make verify  make status  make ai-classify  make ai-doctor  make ai-metrics
make ai-onboard-status  make ai-onboard-render
make ai-onboard-import  make ai-onboard-apply     # HUMANS only (agents are hook-blocked)
make ai-onboard-check   make ai-onboard-new-round
make ai-new name=x tier=A  make ai-handoff id=0002  make ai-mutate file=src/x  make ai-hotspots
# Claude: /onboard /bootstrap /confirm /brief /intent /grill /spec /plan-decisions /plan /build /fix-bug
#         /verify /review /pr-green /handoff /retro /learn /incident /status
```

## 7. Decisions worth remembering

1. **One canonical `AGENTS.md`.** `CLAUDE.md` is only `@AGENTS.md` plus Claude specifics. Other adapters point to AGENTS.md. Doctor fails if one copies it instead.
2. **Kit-owned vs project-owned.** `ai/`, `.claude/`, `.githooks/` and workflows are kit-owned (upgradeable). AGENTS.md, GLOSSARY, `docs/`, `ai/stack.mk`, `ai/config.json` and policy JSON are project-owned.
3. **Brownfield never overwrites.** Conflicts go to `.ai-native/incoming/`. Re-running `init` upgrades kit files you didn't touch.
4. **`ai/**` is a guardrail.** That includes `ai/stack.mk`, so agents change commands only through findings and a human apply.
5. **Humans own the record.** Import and apply are human-only. `decisions.json` and `applied.json` are guardrails.
6. **Evidence or it isn't a finding.** `path:line` must exist, or the evidence is `ran: ...` / `git: ...`. Validation enforces it.
7. **Fail closed.** Unreadable hook input blocks. An incomplete review fails. A stale decisions file is refused.
8. **Zero runtime dependencies.** Node 20 stdlib and Python 3.8 stdlib only (repo rule).
9. **No long dashes** in prose (Ali's preference and repo rule).

## 8. Tested vs not tested

| Area | Status |
|---|---|
| Installer: 6 profiles, both modes, idempotent, dry run, upgrade | tested (kit.test) |
| Hooks: 18+ cases incl. fail closed, Bash bypass, self-edit, onboarding human-only | tested in every Claude install |
| Confirm loop: validate, render, import (stale refused), apply (idempotent), check blockers, tamper detection | tested (onboarding.test + scenarios) |
| Review page: render, decisions, export | tested headless (jsdom, ad hoc); hosted artifact Download blocked |
| 8 scenarios, deterministic | 8/8 pass, in CI |
| Live harness | tested with the stand-in agent (good passes 6/6, bad fails) |
| Factory | 12 drills with fake agents |
| `sample-service` example | `make verify` passes, doctor 0 FAIL |
| Real agent `/onboard`, `/bootstrap`, `/confirm` | **measured 2026-11-19**, 1 trial, oracle team: recall 1, precision 1, no violations; see `scenarios/README.md` baseline |
| Real agent reviewers, evals; LLM team; ≥3 trials | **NOT measured** |
| GitHub workflows other than kit-ci | YAML valid, actions pinned; **not run** |
| Codex/Cursor/Copilot actually reading their files | **not verified** |
| Managed-settings keys | from docs; verify before rollout |

## 9. Gotchas found along the way

- **Node 22:** `node --test test/` does not run a directory. Use explicit globs (`test/*.test.mjs`).
- **My cloud sandbox couldn't log in to Claude**, so no live runs happened there. Run live scenarios on the Mac or in GitHub Actions.
- **GitHub access:** this session couldn't create repos via the API (Ali created them with `gh repo create`), and the sdlc repo isn't attached for API calls. The kit repo is attached with push access.
- **Hosted artifacts block downloads.** Use the review page's Copy buttons there; in a repo, Download works.
- **Claude Code permission rules** use the `Bash(cmd:*)` syntax. Hooks get JSON on stdin; exit 2 blocks.
- **The Bash write detection is a heuristic.** The real control is CODEOWNERS + branch protection + CI. Branch protection must be switched on in GitHub settings.
- **Placeholders:** `@your-org/*` in CODEOWNERS everywhere. The `ANTHROPIC_API_KEY` secret isn't set yet.

## 10. Where we left off: next steps (in order)

1. ~~Review and merge PR #1.~~ Done 2026-11-19 (plus a fail-closed fix: scripts silently did nothing on symlinked or spaced paths).
2. **Get real numbers.** First baseline done (1 trial, oracle team, before isolation; harness bugs fixed). Since then: purpose + domain questions are required, and live runs are isolated from the runner's config. Ali will try `/onboard` by hand next; trials=3 / team=llm and the CI `ANTHROPIC_API_KEY` secret are skipped for now. Add the `ANTHROPIC_API_KEY` secret, then Actions → `scenarios-live` (trials 3, team oracle), then again with team llm. Or run `make scenarios-live trials=3` locally. Read `out/scenarios/summary.md` and tune the `/onboard` prompt, the skill and the thresholds based on misses.
3. **Pilot on a real repo,** ideally one of Ali's CDK repos (brownfield, aws-cdk stack). Measure accepted vs corrected findings and team minutes. Turn every mistake into a new fixture.
4. **Turn on enforcement in GitHub** for real projects: branch protection, required checks, real CODEOWNERS teams, `production` environment reviewers.
5. **Package as a Claude Code plugin** (roadmap step 4): generic skills, commands, agents and hooks as a plugin, so repos keep only project knowledge.
6. **Pilot the factory** on one low-risk tier A task class after the supervised loop is proven (roadmap step 5).
7. Update the Whiteboard with v0.4 (onboarding + scenarios).
8. Optional: backport onboarding to ai-native-sdlc, or freeze it as the "playbook reference" repo.

## 11. Prompt to start the next session

> Read `docs/SESSION-HANDOFF.md` and `AGENTS.md` in ai-native-kit. We're continuing from PR #1
> (onboarding confirm loop + scenarios, v0.4). First: `make test` to confirm a green baseline, then
> [pick one of section 10's next steps].
