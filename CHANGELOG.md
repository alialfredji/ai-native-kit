# Changelog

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
