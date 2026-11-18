---
name: incident-to-intent
description: Use when an anomaly, alert, metric breach, incident, failing pipeline, security finding or on-call report needs diagnosis, or must be turned into an intent.md and a post-mortem. Used headless by maintain/watch.py and interactively by /incident.
---

# Incident to intent (Stage 6: Maintain)

Closing the loop: production signals re-enter the pipeline as `intent.md`, so fixes get the same
spec/plan/review/gates as any other change.

## Diagnose (read-only)
1. Gather evidence: the breached metric and band, recent deploys (`git log`, `gh run view`),
   related lessons in `docs/lessons/`, the relevant code.
2. Form hypotheses, rank by evidence. Say what would falsify each.
3. Confidence: high / medium / low, with why.

## Write intent.md
`./ai/scripts/new-work.sh incident-<metric-or-symptom>` then fill:
- **Problem**: anomaly and evidence (metric, value, band, time, links).
- **Proposed outcome**: metric back within band and the cause removed.
- **Affected users and systems**.
- **Open questions**: what the evidence does not settle.
- Frontmatter `originator: "maintain/watch.py"` (or the human/channel) and `status: draft`.

## Then
- On-call triages: fix now / schedule / dismiss. Dismissals tune `maintain/bands.yaml`.
- Every fix adds a regression eval in `evals/` (owning team writes it).
- Write the post-mortem from `ai/templates/incident.md` to `docs/lessons/YYYY-MM-DD-<slug>.md`.
  Future investigations read `docs/lessons/` first.

## Never
- Never deploy, roll back or merge on your own. Pre-approved runbooks (`maintain/runbooks/`) are
  triggered by the pipeline at 3σ, not by you.
