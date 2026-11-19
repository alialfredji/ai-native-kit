---
description: New project. Ask the team what only they know, propose profile/glossary/rules/commands, then a walking skeleton after confirmation
argument-hint: <one line: what are we building and for whom>
---
New project: $ARGUMENTS. Use the `project-onboarding` skill.

**Round 1: learn (no code yet)**
1. Write `onboarding/findings.json` with mostly `question`s (8-12, riskiest first), each with a `topic`: users and
   their task (`purpose`, always), the domain rules and words only experts know (`domain`, always), the 3
   critical journeys, data (personal? money?), boundaries and external services, what must never happen, expected
   load, acceptable downtime/data loss, owners (product, security, release), environments and approvals.
   Each with `why` and a `suggested` answer. Render fails without a `purpose` and a `domain` question.
2. Add what you can already propose from the one-liner and the chosen profile/stack: `glossary_term`s,
   `invariant`s, `routing_trigger`s, `command`s for the stack (evidence: `ai/stack.mk:1` or the stack docs you read).
3. `make ai-onboard-render`. Ask the team to review `onboarding/review.html`, then import and apply (human steps).

**Round 2: build the skeleton (after `make ai-onboard-status` says applied)**
4. `/confirm` applies answers to PROJECT-PROFILE.md, GLOSSARY.md, AGENTS.md and ADRs (stack, hosting, auth).
5. Walking skeleton: the thinnest end-to-end slice (one route/screen, one test per layer, CI green). If the real
   commands differ from `ai/stack.mk`, propose `command` findings in a short second review round (stack.mk is a
   guardrail). `make verify` must pass.
6. First work item: `/brief` (tier A) or `/intent` (B/C) for journey #1. `make ai-doctor`: 0 FAIL.
