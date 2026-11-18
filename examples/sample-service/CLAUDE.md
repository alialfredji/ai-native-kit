@AGENTS.md

# Claude Code specifics

Everything in AGENTS.md applies. This file only adds what is specific to Claude Code.
Do not copy AGENTS.md content here: one source, no drift.

- **Plan mode** (Shift+Tab) for `/plan` and for anything tier B/C before editing.
- **Slash commands**: `/bootstrap` `/brief` `/build` `/confirm` `/fix-bug` `/grill` `/handoff` `/incident` `/intent` `/learn` `/plan` `/plan-decisions` `/pr-green` `/retro` `/review` `/spec` `/status` `/verify`.
- **Subagents** keep jobs out of your context: `researcher` (read-only digging), `verifier` (fresh check, never fixes),
  `spec-reviewer` and `code-reviewer` (two independent reviews), `simplifier`, `adversarial-reviewer` (headless gate).
- **Hooks** enforce what AGENTS.md says: guardrail/frozen paths, secrets, Bash bypasses, production gate,
  per-file checks after each edit, and a Stop gate that re-runs verify. A block message names the route to approval.
- **MCP**: see docs/TOOLS.md. Approve project servers on first use.
- Same mistake twice? `/learn` adds the correction to AGENTS.md (Known error patterns).
