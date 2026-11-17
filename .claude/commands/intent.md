---
description: Stage 1. Brainstorm an idea into intent/NNNN-slug/intent.md
argument-hint: <the idea or problem, in your words>
---
Use the `intent-writer` skill.

Idea from the originator: $ARGUMENTS

Ask analyst questions (scope, users, constraints, success criteria, unknowns) until every section of
`templates/intent.md` is concrete. Keep the originator's words in Problem. Then create the file with
`./scripts/new-work.sh <slug>`, fill it, show it, ask what you got wrong, correct, and commit
`intent(NNNN): <title>`. Leave `status: draft` for the product owner.
