---
id: "ADR-0005"
title: Zero runtime dependencies in the sample service
status: accepted
date: 2026-11-18
deciders: [tech lead]
---

# ADR-0005: Zero runtime dependencies in the sample service

## Context
The sample service exists to demonstrate the loop. Dependencies add supply-chain risk and setup friction.

## Decision
Node standard library only. Lint and format are small in-repo scripts.

## Alternatives considered
- eslint/prettier/vitest: better tools, more setup; right for a real product.

## Consequences
Swap in real tools when this becomes a real service; keep the Makefile target names.

## Reconsider when
The repo hosts real product code.
