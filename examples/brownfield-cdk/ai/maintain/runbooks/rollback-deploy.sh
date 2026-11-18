#!/usr/bin/env bash
# Pre-approved runbook: roll back the last deploy in the environment that breached.
# Triggered by maintain/watch.py at 3σ ONLY after the adversarial gate says CONTINUE
# and a deploy happened inside requires_recent_deploy_hours.
# Production still needs RELEASE_APPROVAL (set by the CI environment approval), so in practice
# the loop rolls back staging on its own and PAGES a release manager for production.
set -euo pipefail
cd "$(dirname "$0")/../../.."
env="${ROLLBACK_ENV:-staging}"
./ai/scripts/rollback.sh "$env"
