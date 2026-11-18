---
description: Multi-session planning. Build a decision map of the riskiest unknowns before any implementation
argument-hint: <destination, e.g. "publish approved revisions reliably">
---
Destination: $ARGUMENTS

Use `ai/templates/decision-map.md` in the relevant work item folder (create one with `make -f ai/ai.mk ai-new name=<slug> tier=B`).
State destination and exclusions. List the 3 most consequential unknowns, each with how it gets answered
(stakeholder decision, research, prototype, bounded investigation), dependencies and owner. Start with the riskiest.
Do not implement. When questions settle, split into thin vertical slices with acceptance examples, test seams and
checks. Write `/handoff` at the end of each session.
