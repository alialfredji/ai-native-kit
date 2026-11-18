#!/usr/bin/env bash
# Create a work item, sized by risk tier (ai/policy/risk-routing.json, docs/RISK-TIERS.md):
#   tier A: intent/NNNN-slug/brief.md   (one short change brief is the whole plan)
#   tier B/C: intent/NNNN-slug/intent.md (then spec.md, plan.md)
# Usage: ai/scripts/new-work.sh <slug> [A|B|C]
set -euo pipefail
cd "$(dirname "$0")/../.."
slug="${1:-}"; tier="${2:-B}"
[[ -z "$slug" ]] && { echo "usage: make new name=<short-slug> [tier=A|B|C]" >&2; exit 1; }
[[ "$tier" =~ ^[ABC]$ ]] || { echo "tier must be A, B or C" >&2; exit 1; }
slug=$(echo "$slug" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9-')
mkdir -p intent
last=$(ls -1 intent 2>/dev/null | grep -E '^[0-9]{4}-' | sort | tail -n1 | cut -c1-4 || true)
next=$(printf "%04d" $((10#${last:-0} + 1)))
dir="intent/${next}-${slug}"; mkdir -p "$dir"
if [[ "$tier" == A ]]; then src=ai/templates/change-brief.md; out="$dir/brief.md"; else src=ai/templates/intent.md; out="$dir/intent.md"; fi
sed -e "s/\"NNNN\"/\"${next}\"/" -e "s/<title>/${slug}/" -e "s/^tier: .*/tier: ${tier}/" "$src" > "$out"
echo "$out"
