# REVIEW.md

Owner: tech lead. Read by the AI reviewer (`.github/workflows/claude-review.yml`, `/review`)
and by humans. Tuned monthly (see bottom).

## Passes (run every pass on every PR, in this order)
1. **Bugs and logic**: wrong conditions, off-by-one, unhandled errors, race conditions, broken edge cases.
2. **Security**: injection, missing gateway auth on state-changing routes, unknown fields accepted,
   missing audit event, PII in logs, secrets in diff. Run `make policy` and include its output.
3. **Compliance with intent**: the diff matches `spec.md` requirements and `plan.md` files/work order
   for the `Work: NNNN` item. Flag scope creep and unplanned files. Flag spec requirements with no test.
4. **Design principles**: `docs/design/` for UI, `CLAUDE.md` conventions for code.
5. **CLAUDE.md freshness**: flag when the PR makes a CLAUDE.md line wrong or reveals a missing one.

## Severity
- **Important**: behavior breaks, data leak, policy breach, missing test for a requirement,
  plan drift without a Deviations log entry. Must be resolved or explicitly accepted by a code owner.
- **Nit**: style, naming, small readability. Never blocks.

## Limits
- Max **5 nits** per review. Summarize the rest as "+N more nits".
- Rank findings by severity. One finding per issue, with file:line and a concrete fix.
- Findings never approve or block a PR alone. Code-owner approval is required by branch protection.

## Exclusions (do not comment on)
- `src/generated/**` (generated), `package-lock.json`.
- Anything CI already enforces: formatting, lint rules in `scripts/lint.mjs`, test pass/fail.

## Output format
```
## Review: <PR title>
Severity tally: Important=<n> Nit=<n>
### Important
- [file:line] problem. Fix: ...
### Nits (max 5)
- ...
### Policy check output
<make policy output>
```
The severity tally line is machine-read: CI can gate merge on `Important=0`.

## Monthly tuning (tech lead)
- Rate a sample of last month's findings: useful / noise / wrong.
- Noise pattern? Add an exclusion. Missed defect that escaped? Add a pass item and an eval.
- Recurring finding? Move it into `CLAUDE.md`, a skill, or a lint rule so it stops recurring.
