# Sources and where they landed

| Source | Idea used | In the kit |
|---|---|---|
| Anthropic, [The AI-Native SDLC Playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook) | six-stage loop, artifacts per stage, gates, CLAUDE.md, skills, hooks, subagents, REVIEW.md, evals in CI, CI/CD judgment steps, maintain loop, managed settings | the whole spine: `intent/`, `.claude/`, `ai/evals`, `ai/maintain`, workflows |
| Ali's reading paper: *Software quality and AI* (2026-11-13) | separate the five quality questions; depth from consequences; project profiles; invariants; review routing (rules minimum ∪ AI additions; incomplete = fail); scenario families; data-access requirements; CI trust split; hooks as software; evals with forbidden actions | `docs/RISK-TIERS.md`, `ai/policy/risk-routing.json`, profiles, `docs/DATA-ACCESS.md`, REVIEW.md, `validate-review.mjs`, hook tests, eval cases |
| Ali's *Software Factory fieldbook* (2026-11-12) | glossary with counterexamples; decision maps across sessions; spec vs standards reviews; deep modules and characterisation; feedback ladder and evidence packets; controller state machine with budgets and drills; metrics with denominators; one canonical policy with thin adapters | `domain-grill`, `/plan-decisions`, `spec-reviewer` + `code-reviewer`, `codebase-design`, `test-design`, `ai/factory/`, `metrics.mjs`, adapters |
| Anthropic, [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) | tasks, trials, graders, outcomes; repeated runs | `ai/evals/run.sh` trials, `check.mjs` |
| Anthropic, [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | durable state, incremental verified progress | `progress.md` handoffs, SessionStart hook |
| Stripe, Minions parts 1-2 | deterministic steps around agent steps, isolated environments, bounded CI repair | factory controller |
| GitHub, Actions secure use + `pull_request_target` guidance | least privilege, untrusted input, pin to SHAs, split privileged stages | workflows, `check-actions-pinned.mjs` |
| OWASP ASVS, prompt-injection cheat sheet, MASVS | verifiable security requirements; instructions in content are data; mobile checks | `secure-api-review`, `inj-001` eval, mobile profile |
| Google eng-practices review guide | what reviewers look for; tests that would fail | REVIEW.md passes |
| Ousterhout, *A Philosophy of Software Design*; Nygard ADRs; Fowler ubiquitous language | deep modules; decision records; shared language | `codebase-design`, `docs/adr`, GLOSSARY.md |
| Stryker / mutation testing | surviving mutants reveal missing assertions | `ai/scripts/mutate.mjs` |
| dependency-cruiser | enforce import boundaries | `ai/policy/boundaries.json` + `check-boundaries.mjs` (zero-dep version) |
| Matt Pocock / AI Hero skills (grill-with-docs, wayfinder, code-review, PR, retro, TDD) | the named practices, re-expressed as original skills here; no course material copied | `domain-grill`, `/plan-decisions`, reviewers, `retro`, `test-design` |

Vendor case studies (Stripe, OpenAI, Anthropic) are experience reports, not evidence your team gets the same
results. Measure your own accepted-result rate, rework and human minutes (`make ai-metrics`).
