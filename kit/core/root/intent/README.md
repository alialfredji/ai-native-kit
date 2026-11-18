# intent/

One folder per change: `intent/NNNN-slug/`. Created with `make ai-new name=<slug> tier=A|B|C`.

| Tier | Files | Created by |
|---|---|---|
| A | `brief.md` | `/brief` or `make ai-new ... tier=A` |
| B, C | `intent.md` → `spec.md` → `plan.md` | `/intent`, `/spec`, `/plan` |
| any | `progress.md` (handoff), `decision-map.md` (multi-session planning) | `/handoff`, `/plan-decisions` |

The commit chain of these files is the audit trail. Commits touching code carry `Work: NNNN`.
