#!/usr/bin/env bash
# Run one eval's checks inside the worktree the agent worked in.
# Usage: evals/check.sh <eval.json> <workdir>
set -uo pipefail
eval_file="$1"; dir="$2"
fail=0
while IFS=$'\t' read -r name cmd; do
  if ( cd "$dir" && bash -c "$cmd" ) >/dev/null 2>&1; then echo "  ok   $name"; else echo "  FAIL $name"; fail=1; fi
done < <(node -e "for (const c of require('$eval_file').checks) console.log(c.name + '\t' + c.cmd)")
exit $fail
