#!/usr/bin/env bash
# Rollback as ONE command. Rehearse it regularly in staging (playbook: Stage 5).
# Replace the body with your platform call (ArgoCD, ECS, CDK, Lambda alias shift...).
# In production this is exposed to agents as an MCP tool scoped per environment,
# never as a shell script holding credentials.
set -euo pipefail
env="${1:-staging}"
case "$env" in
  dev|staging) ;;
  production)
    if [[ -z "${RELEASE_APPROVAL:-}" ]]; then
      echo "BLOCKED: production rollback needs RELEASE_APPROVAL (release manager). See docs/GATES.md" >&2
      exit 2
    fi ;;
  *) echo "unknown env: $env" >&2; exit 1 ;;
esac
prev=$(git describe --tags --abbrev=0 HEAD^ 2>/dev/null || echo "previous-release")
echo "[rollback] env=$env target=$prev (dry stub: wire to your deploy tool)"
