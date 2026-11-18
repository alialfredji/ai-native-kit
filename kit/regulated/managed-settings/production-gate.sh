#!/usr/bin/env bash
# Non-negotiable production gate, deployed via managed settings (engineers cannot disable it).
# Playbook example: PreToolUse on Bash. Parse the command from stdin with jq.
# If it mentions deploy AND production and RELEASE_APPROVAL is unset: exit 2.
# Exit 2 blocks the action and hands this message to Claude.
cmd=$(jq -r '.tool_input.command // ""')
if [[ "$cmd" == *deploy* && "$cmd" == *production* && -z "${RELEASE_APPROVAL:-}" ]]; then
  echo "BLOCKED: production deploy requires release-manager approval. Route: prepare the release PR and request approval on the 'production' environment in CI." >&2
  exit 2
fi
exit 0
