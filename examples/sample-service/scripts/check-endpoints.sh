#!/usr/bin/env bash
# Wrapper so skills, CI and humans call the same thing.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/check-endpoints.mjs
