---
id: "ADR-0002"
title: Agents cannot edit their own guardrails
status: accepted
date: 2026-11-18
deciders: [platform, tech lead]
---

# ADR-0002: Agents cannot edit their own guardrails

## Context
An agent that can edit hooks, settings, CI, REVIEW.md, evals or check scripts can weaken the checks that
grade its own work, by accident or through prompt injection.

## Decision
Guardrail paths are listed in `ai/policy/guardrail-paths.txt` and enforced in four layers:
permission deny rules, the Edit/Write hook, a Bash write-detection hook, and CODEOWNERS + CI (which
reads policy from the base branch). The "done" gate runs `make -f ai/ai.mk ai-verify` itself instead of trusting a stamp.

## Alternatives considered
- Trust CLAUDE.md instructions: advisory only.
- Hooks only: a shell or another client can route around them.

## Consequences
Humans make guardrail changes by PR. Agents propose them in summaries or PR comments.
The Bash check is heuristic; the merge gate is the real control.

## Reconsider when
Managed settings (`allowManagedHooksOnly`) make the project-level layers redundant.
