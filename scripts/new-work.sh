#!/usr/bin/env bash
# Create intent/NNNN-<slug>/intent.md from the org template.
# Usage: scripts/new-work.sh <slug>
set -euo pipefail
cd "$(dirname "$0")/.."
slug="${1:-}"
[[ -z "$slug" ]] && { echo "usage: make new name=<short-slug>" >&2; exit 1; }
slug=$(echo "$slug" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9-')

last=$(ls -1 intent 2>/dev/null | grep -E '^[0-9]{4}-' | sort | tail -n1 | cut -c1-4 || true)
next=$(printf "%04d" $((10#${last:-0} + 1)))
dir="intent/${next}-${slug}"
mkdir -p "$dir"
sed -e "s/\"NNNN\"/\"${next}\"/" -e "s/<title>/${slug}/" templates/intent.md > "$dir/intent.md"
echo "$dir/intent.md"
