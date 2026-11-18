#!/usr/bin/env bash
# Lock the failing test during a bug fix (agent may lock; only a human unlocks).
# Usage: scripts/test-lock.sh lock <test-file> | unlock | status
set -euo pipefail
cd "$(dirname "$0")/../.."
f=.claude/state/test-lock
case "${1:-status}" in
  lock)   [[ -f "${2:-}" ]] || { echo "usage: lock <existing test file>" >&2; exit 1; }
          mkdir -p .claude/state; echo "$2" >> "$f"; sort -u "$f" -o "$f"; echo "locked: $2" ;;
  unlock) rm -f "$f"; echo "unlocked" ;;
  status) [[ -f "$f" ]] && cat "$f" || echo "no lock" ;;
esac
