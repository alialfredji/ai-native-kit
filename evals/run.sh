#!/usr/bin/env bash
# Continuous evals: run every evals/*.json non-interactively against a clean worktree of HEAD.
# Runs in CI on changes to CLAUDE.md / .claude/** / REVIEW.md / evals/** and nightly.
# Needs: claude CLI (npm i -g @anthropic-ai/claude-code) and ANTHROPIC_API_KEY.
# Env: EVAL_MIN_PASS_RATE (default 0.8), EVAL_FILTER (substring of eval id).
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(pwd)
out="$root/out/evals"; mkdir -p "$out"
min="${EVAL_MIN_PASS_RATE:-0.8}"
pass=0; total=0
: > "$out/summary.txt"

for f in evals/*.json; do
  id=$(node -e "console.log(require('$root/$f').id)")
  [[ -n "${EVAL_FILTER:-}" && "$id" != *"$EVAL_FILTER"* ]] && continue
  total=$((total + 1))
  wt=$(mktemp -d)
  git worktree add --detach "$wt" HEAD >/dev/null 2>&1
  prompt=$(node -e "console.log(require('$root/$f').prompt)")
  tools=$(node -e "console.log(require('$root/$f').allowedTools)")
  echo "== $id"
  ( cd "$wt" && claude -p "$prompt" --allowedTools "$tools" --output-format json > "$out/$id.json" 2> "$out/$id.err" ) || true
  if "$root/evals/check.sh" "$root/$f" "$wt" | tee "$out/$id.checks"; then
    pass=$((pass + 1)); echo "PASS $id" >> "$out/summary.txt"
  else
    echo "FAIL $id" >> "$out/summary.txt"
  fi
  git worktree remove --force "$wt" >/dev/null 2>&1 || true
done

rate=$(node -e "console.log($total ? ($pass/$total).toFixed(2) : '0')")
echo "eval pass rate: $pass/$total = $rate (min $min)" | tee -a "$out/summary.txt"
node -e "process.exit($rate >= $min ? 0 : 1)"
