---
description: Review a PR or the current branch against REVIEW.md
argument-hint: [PR number] (default: current branch vs main)
---
Review PR "$ARGUMENTS" (if empty: the current branch vs main) following `REVIEW.md` exactly: all passes in order, severity
rules, max 5 nits, exclusions, output format with the severity tally line.

Get the diff with `gh pr diff $ARGUMENTS` (PR) or `git diff main...HEAD` (branch). Find the work item
from the `Work: NNNN` trailers and check the diff against its spec.md and plan.md. Use the
`secure-api-review` skill for routes and include `make policy` output.
