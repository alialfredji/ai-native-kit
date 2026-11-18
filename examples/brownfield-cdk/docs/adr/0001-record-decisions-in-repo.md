---
id: "ADR-0001"
title: Record decisions as ADRs in the repo
status: accepted
date: 2026-11-18
deciders: [tech lead]
---

# ADR-0001: Record significant decisions as ADRs in the repo

## Context
Agents start every session without memory. Rationale that lives in chat or in people's heads is lost,
and agents then "fix" deliberate choices.

## Decision
Significant decisions get a short ADR in `docs/adr/`. Specs and plans link them. CLAUDE.md points here.

## Alternatives considered
- Wiki pages: not versioned with the code, agents rarely see them.
- Comments in code: scattered, no alternatives or consequences.

## Consequences
A little writing per decision. Reviewers and agents can check a change against recorded intent.

## Reconsider when
ADRs go stale or nobody reads them (check in the monthly review tuning).
