---
name: codebase-design
description: Use when refactoring, untangling legacy code, adding a module or interface, deciding where code should live, fixing a change that touches too many files, or making a codebase easier for agents and people to navigate.
---

# Codebase design: make the next change cheaper

## Principles
- **Deep modules**: lots of behaviour behind a small interface. A wrapper per function is not design.
- The module that owns a business invariant hides its persistence and side effects.
- Seams at meaningful boundaries (clock, network, notification, storage) so tests control effects while
  exercising real domain logic.
- Transport details (HTTP status) live in adapters; the domain returns explicit outcomes.
- Fewer coherent modules beat many thin ones. Lower line count is not the goal.

## Legacy rescue (brownfield)
1. Pick ONE painful change path (`make -f ai/ai.mk ai-hotspots` helps). Map callers, data and side effects. Cite files.
2. Write **characterisation tests** of current external behaviour. Separate intended behaviour (preserve) from
   known defects (specify explicitly; don't bless bugs as requirements).
3. Design the public contract first: inputs, outputs, errors, invariants, retry semantics.
4. Refactor one vertical path behind it. Supported behaviour stays the same (tests prove it).
5. Enforce one forbidden dependency in `ai/policy/boundaries.json` (propose it; a human edits policy).
6. Compare a similar change before/after: what does the caller no longer need to know?

## Output
A short design note (or ADR if significant): contract, what moved, what callers no longer know, boundary rule
added, behaviour-preservation evidence.
