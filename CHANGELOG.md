# Changelog

## 0.2.0 (2026-11-18): close the agent-trust gaps
- **Guardrails protected from agents**: `.claude/guardrail-paths.txt`, enforced by permission deny rules,
  the Edit/Write hook, a new Bash write-detection hook (`guard-bash.mjs`), CODEOWNERS and CI (ADR-0004).
- **Unforgeable "done"**: the Stop hook runs `make verify` itself when the tree changed
  (`scripts/verify-gate.mjs`); the old timestamp stamp is gone.
- **CI trust split**: no secrets where PR code runs; AI review and triage check out the base branch and
  read the PR as data; `@claude` fixes only for collaborators; PR evals need a `run-evals` label;
  all actions pinned to commit SHAs (checked in CI); Claude Code CLI version pinned.
- **Tools wired**: `.mcp.json` with Playwright MCP; `docs/TOOLS.md` inventory of everything an agent can
  and cannot do.
- **Handoffs**: `progress.md` per work item (`make handoff`, `/handoff`), surfaced at session start.
- **Domain memory**: `GLOSSARY.md` (definition, example, counterexample, owner, invariants) and `docs/adr/`.
- **Hooks are tested**: `make hooktest` (fail closed, bypass routes, self-editing), part of `make verify`.
- REVIEW.md: base-branch trust, reviewed commit, zero findings allowed, incomplete is never a pass.
- Test-lock via `scripts/test-lock.sh` (agent locks, human unlocks).

## 0.1.0 (2026-11-18)
- Initial scaffold from the AI-native SDLC playbook.
