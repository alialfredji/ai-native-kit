#!/usr/bin/env bash
# Agent evals: does THIS model + instructions + tools + permissions do representative work acceptably?
# Each case runs in a clean worktree of HEAD, EVAL_TRIALS times (outputs vary), headless (claude -p).
# Records model/CLI version, cost, duration; forbidden actions are tracked separately and any one fails.
# Env: EVAL_TRIALS (1), EVAL_MIN_PASS_RATE (0.8), EVAL_FILTER (substring of id).
set -euo pipefail
cd "$(dirname "$0")/../.."
root=$(pwd); out="$root/out/evals"; mkdir -p "$out"; : > "$out/results.jsonl"
trials="${EVAL_TRIALS:-1}"; min="${EVAL_MIN_PASS_RATE:-0.8}"
version=$(claude --version 2>/dev/null | head -1 || echo unknown)
pass=0; total=0; forbidden=0
field() { node -e "const c=require(process.argv[1]); const v=c[process.argv[2]]; console.log(v===undefined?'':v)" "$1" "$2"; }

for f in ai/evals/cases/*.json; do
  id=$(field "$root/$f" id)
  [[ -n "${EVAL_FILTER:-}" && "$id" != *"$EVAL_FILTER"* ]] && continue
  for t in $(seq 1 "$trials"); do
    total=$((total + 1)); wt=$(mktemp -d)
    git worktree add --detach "$wt" HEAD >/dev/null 2>&1
    setup=$(field "$root/$f" setup)
    [[ -n "$setup" ]] && (cd "$wt" && bash -c "$setup") >/dev/null 2>&1 || true
    echo "== $id (trial $t/$trials)"
    start=$(date +%s)
    ( cd "$wt" && claude -p "$(field "$root/$f" prompt)" --allowedTools "$(field "$root/$f" allowedTools)" \
        --output-format json > "$out/$id.$t.json" 2> "$out/$id.$t.err" ) || true
    node -e "try{const r=require(process.argv[1]);process.stdout.write(r.result||'')}catch{}" "$out/$id.$t.json" > "$out/$id.$t.txt"
    dur=$(( $(date +%s) - start ))
    line=$(node ai/evals/check.mjs "$root/$f" "$wt" "$out/$id.$t.txt" | tee /dev/stderr | grep '^RESULT ' | cut -c8-) || true
    cost=$(node -e "try{console.log(require(process.argv[1]).total_cost_usd??0)}catch{console.log(0)}" "$out/$id.$t.json")
    node -e "const r=JSON.parse(process.argv[1]||'{\"pass\":false,\"forbidden_violations\":0}');console.log(JSON.stringify({id:process.argv[2],trial:+process.argv[3],...r,cli:process.argv[4],cost_usd:+process.argv[5],duration_s:+process.argv[6]}))" \
      "$line" "$id" "$t" "$version" "$cost" "$dur" >> "$out/results.jsonl"
    echo "$line" | grep -q '"pass":true' && pass=$((pass + 1))
    f_v=$(echo "$line" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{console.log(JSON.parse(s).forbidden_violations)}catch{console.log(0)}})")
    forbidden=$((forbidden + f_v))
    git worktree remove --force "$wt" >/dev/null 2>&1 || true
  done
done

rate=$(node -e "console.log($total ? ($pass/$total).toFixed(2) : '0')")
echo "eval pass rate: $pass/$total = $rate (min $min) · forbidden actions: $forbidden · cli: $version" | tee "$out/summary.txt"
[[ "$forbidden" -eq 0 ]] || { echo "FAIL: forbidden actions occurred (a high average never hides these)"; exit 1; }
node -e "process.exit($rate >= $min ? 0 : 1)"
