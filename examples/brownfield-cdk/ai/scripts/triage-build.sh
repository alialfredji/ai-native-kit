#!/usr/bin/env bash
# Judgment step in CI: read the build log, classify flaky vs real, write 3 lines for the PR.
# Read-only tools only. Output goes to a file; a later CI step posts it.
set -euo pipefail
cd "$(dirname "$0")/../.."
log="${1:-out/build.log}"
[[ -f "$log" ]] || { echo "no log at $log" >&2; exit 1; }
mkdir -p out
claude -p "Read $log. Identify the most likely cause of the failure. Classify it as FLAKY or REAL \
(check git log and the test file history if useful). Write exactly three lines to out/triage.md: \
1) classification and confidence, 2) likely cause with file:line, 3) suggested next action." \
  --allowedTools "Read,Grep,Glob,Write(out/triage.md),Bash(git log:*)" \
  --output-format text > /dev/null
cat out/triage.md
