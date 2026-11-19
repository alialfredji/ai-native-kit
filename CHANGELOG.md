# Changelog

## Unreleased
- **Always ask purpose and domain**: round 1 of `/onboard` and `/bootstrap` must include at least one
  `"topic": "purpose"` and one `"topic": "domain"` question, even when the README seems to answer them (its
  version goes in `suggested`). `make ai-onboard-render` refuses findings without them, for every agent.
  Questions get a `topic` field (schema + validation). Follow-up rounds may skip them.
- **Isolated live runs**: the agent under test loads only the project's settings, hooks and `.mcp.json`. It no
  longer sees the runner's user config, plugins, CLAUDE.md, MCP connectors (mail, chat, drives) or auto-memory
  (`--setting-sources project,local --strict-mcp-config`, auto-memory off). `--no-isolate` to debug.
- **Scenarios**: first real live baseline (see `scenarios/README.md`). Fixed harness bugs it exposed: the oracle
  team answered unrelated questions (now one answer per topic, matched on the title), coverage counted
  why/suggested text, recall counted protected paths the install already enforces, after-confirm checks were
  case-sensitive.

## 0.4.0 (2026-11-18): onboarding you can confirm, and scenarios that test it
- **Confirm loop**: agent writes `onboarding/findings.json` (evidence required) → team reviews in
  `onboarding/review.html` (checkboxes, corrections, answers, download) → humans run `make ai-onboard-import`
  and `make ai-onboard-apply` (agents are blocked from both) → `/confirm` → `make ai-onboard-check`.
  `ai/scripts/onboarding.mjs`: validate, render, import (refuses stale decisions), apply (idempotent,
  structured kinds only), check (blocks on undecided items, unticked agent items, bare TODO(profile), tampering), archive.
- `/onboard` and `/bootstrap` rewritten around findings + questions; new `/confirm`; new skill `project-onboarding`.
- Doctor reports the onboarding phase; decisions and applied records are guardrails.
- `docs/ONBOARDING.md`: existing project, new project, joining a team (per role), who does what.
- **Fix (fail closed)**: scripts no longer exit 0 doing nothing when the project path has a symlink
  (macOS `/var`, `/tmp`) or a space. Main-module checks compare real paths (`ai/scripts/lib/main.mjs`);
  `.pathname` replaced by `fileURLToPath`. Regression test installs into `My Projects/` through a symlink.
- **Scenarios**: 6 fixture repos with answer keys, grader (recall, precision, question coverage, violations),
  oracle team and LLM team, runner with a deterministic matrix (8 scenarios, CI) and live mode (`--live`,
  `--trials`, `--team`), stand-in agent to test the harness, `scenarios-live` workflow.
- Fixes: greenfield allowed in a folder with only README/LICENSE; `ai-setup` creates `.claude/state` only for
  Claude installs; fixtures use explicit test globs (Node 22 `--test dir` does not run a directory).

## 0.3.0 (2026-11-18): ai-native-kit
Forked from ai-native-sdlc v0.2 (shared history) and turned into an installer.
- `bin/ai-native.mjs`: `init` (greenfield/brownfield, profiles, stacks, agents, CI, factory), `list`, `doctor`;
  idempotent; re-run = upgrade; brownfield never overwrites (conflicts → `.ai-native/incoming/`); manifest.
- Canonical `AGENTS.md` + thin adapters (Claude imports it; Cursor, Copilot point to it; Codex native).
- Risk tiers A/B/C: protected routing policy, `classify-change.mjs` (base-branch policy in CI, `--enforce`),
  change brief for tier A, tier-aware plan drift and status.
- Project profile, data-access profile, RISK-TIERS, TOOLS (rendered per install).
- Six profiles, two modes (`/bootstrap`, `/onboard`), four stack packs (node, python, aws-cdk, playwright+MCP).
- Two fresh-context reviewers (`spec-reviewer`, `code-reviewer`), JSON review report + `validate-review.mjs`.
- Skills: domain-grill, test-design, codebase-design, retro; commands: /brief, /grill, /plan-decisions, /retro.
- `check-boundaries.mjs` (forbidden imports), `mutate.mjs` (mutation check), `hotspots.mjs`, `doctor.mjs`.
- Evals: trials, forbidden actions scored separately, clean/injection/ask/honesty seed cases, results.jsonl.
- Metrics with failures in the denominator (factory + evals).
- Factory controller: state machine, budgets, timeout, repair cap, idempotency, stop switch, 12 drills; CI
  workflow with separate build and publish jobs.
- Examples: `sample-service` (greenfield, verify passes) and `brownfield-cdk`.

## 0.2.0 / 0.1.0
See ai-native-sdlc.
