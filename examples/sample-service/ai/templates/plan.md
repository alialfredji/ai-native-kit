---
id: "NNNN"
spec: ./spec.md
status: draft            # draft | approved | in-build | done
engineer: ""
autonomy: supervised     # supervised | auto (auto only for tight spec + small blast radius)
---

# Plan: <title>

## Files to change
<!-- One path per line, inside backticks. .githooks/commit-msg checks commits against this list. -->
- `src/...`

## Work order
1.

## Proving tests
<!-- Which test proves which requirement. Write them first where possible. -->
| Requirement | Test | Command |
|---|---|---|
| R1 | | `make test` |

## Risks
- Riskiest step:
- What could break:
- Blast radius:

## Alternatives rejected
-

## Parallelism
<!-- Which steps touch disjoint files and can run in separate worktrees. -->

## Deviations log
<!-- If implementation departs from this plan, record it here IN THE SAME COMMIT. -->
