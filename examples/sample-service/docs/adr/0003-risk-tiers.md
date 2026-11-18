---
id: "ADR-0003"
title: Size process and evidence by risk tier
status: accepted
date: 2026-11-18
deciders: [tech lead]
---

# ADR-0003: Size process and evidence by risk tier

## Context
One fixed ceremony (intent, spec, plan for everything) is too heavy for a typo and too light for a data
migration. Diff size is a poor risk signal.

## Decision
Three tiers (docs/RISK-TIERS.md). A protected rule file sets the minimum tier and required checks; the AI may
raise, never lower; humans own exceptions. Tier A uses a one-page brief; B and C use the full chain; C never
runs unattended.

## Alternatives considered
- Same process for every change: wasted effort or false comfort.
- AI-only classification: an agent could talk itself into a lower tier; prompt injection could too.

## Consequences
Routing rules need an owner and monthly tuning. Path rules miss indirect effects, so the AI reviewer's
additions and human judgment stay in the loop.

## Reconsider when
Escaped defects cluster in tier A changes, or tier C overhead blocks routine work.
