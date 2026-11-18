#!/usr/bin/env bash
# Start a parallel Claude session in its own git worktree.
# Rule: split work by files touched. Tasks that share files run sequentially in ONE session.
# Start with 2-3 parallel sessions; add more only while review keeps up.
# Usage: scripts/worktree.sh <name>
set -euo pipefail
name="${1:-}"
[[ -z "$name" ]] && { echo "usage: make worktree name=feature-x" >&2; exit 1; }

if claude --help 2>/dev/null | grep -q -- '--worktree'; then
  exec claude --worktree "$name"          # native worktree support
fi

# Fallback: plain git worktree next to the repo.
root=$(git rev-parse --show-toplevel)
dir="$(dirname "$root")/$(basename "$root")-$name"
git worktree add -b "$name" "$dir" 2>/dev/null || git worktree add "$dir" "$name"
echo "worktree: $dir"
cd "$dir" && exec claude
