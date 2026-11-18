#!/usr/bin/env bash
# Create or show intent/NNNN-*/progress.md: durable state for multi-session work,
# so the next session (human or agent) resumes without the chat history.
# Usage: scripts/handoff.sh <id>
set -euo pipefail
cd "$(dirname "$0")/../.."
id="${1:-}"; [[ -z "$id" ]] && { echo "usage: make handoff id=NNNN" >&2; exit 1; }
id=$(printf "%04d" $((10#$id)))
dir=$(ls -d intent/${id}-* 2>/dev/null | head -1)
[[ -z "$dir" ]] && { echo "no work item $id" >&2; exit 1; }
f="$dir/progress.md"
if [[ ! -f "$f" ]]; then
  sed -e "s/\"NNNN\"/\"$id\"/" -e "s/: NNNN/: $id/" \
      -e "s/^branch: \"\"/branch: \"$(git branch --show-current 2>/dev/null)\"/" \
      -e "s/^updated: \"\"/updated: \"$(date -u +%Y-%m-%dT%H:%MZ)\"/" ai/templates/progress.md > "$f"
  echo "created $f"
fi
cat "$f"
