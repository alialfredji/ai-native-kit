# ai/stack.mk: sample-service (node stack, zero dependencies). Edit freely.
AI_BUILD = npm run -s build
AI_TEST = npm test --silent
AI_ITEST = npm run -s test:integration
AI_LINT = npm run -s lint
AI_POLICY_EXTRA = @./scripts/check-endpoints.sh
AI_CHECK_FILE = @f="$(FILE)"; case "$$f" in *.mjs) node scripts/format.mjs "$$f" >/dev/null && node scripts/lint.mjs "$$f" >/dev/null;; *.md|*.json|*.yml|*.sh) node scripts/format.mjs "$$f" >/dev/null;; esac
