# One command per check. Every target exits non-zero on failure (playbook: Stage 4).
SHELL := /bin/bash
.SHELLFLAGS := -eo pipefail -c
UNIT := $(shell find test/unit -name '*.test.mjs' 2>/dev/null)
INTEG := $(shell find test/integration -name '*.test.mjs' 2>/dev/null)

.PHONY: help setup build gen test itest lint policy hooktest handoff verify maintain-test eval watch new status metrics worktree rollback triage

help: ## list targets
	@grep -E '^[a-z-]+:.*##' Makefile | awk -F':.*## ' '{printf "  make %-14s %s\n", $$1, $$2}'

setup: ## install git hooks, make scripts executable
	git config core.hooksPath .githooks
	chmod +x .githooks/* scripts/*.sh evals/*.sh .claude/hooks/*.mjs
	@mkdir -p .claude/state out
	@echo "setup ok"

build: ## import every module (syntax + resolution)
	@node scripts/build.mjs

gen: ## regenerate src/generated (never edit by hand)
	@node scripts/gen.mjs

test: ## unit tests
	@node --test --test-reporter=spec $(UNIT)

itest: ## integration tests (boots server on random port)
	@node --test --test-reporter=spec $(INTEG)

lint: ## lint + house rules
	@node scripts/lint.mjs

policy: ## security policy checks (secure-api-review skill)
	@./scripts/check-endpoints.sh

hooktest: ## the guardrail hooks are software: test them
	@node --test --test-reporter=spec $(shell find test/hooks -name '*.test.mjs')

maintain-test: ## unit tests for the anomaly watcher
	@python3 -m unittest discover -s maintain -p 'test_*.py' -q

verify: build lint test itest policy hooktest ## everything; required before "done"
	@echo "verify ok"

eval: ## run agent evals (needs claude CLI + ANTHROPIC_API_KEY)
	@./evals/run.sh

watch: ## run the anomaly watcher in dry-run mode
	@python3 maintain/watch.py --dry-run

new: ## new work item: make new name=short-slug
	@./scripts/new-work.sh "$(name)"

status: ## stage of every work item
	@node scripts/status.mjs

metrics: ## leading/lagging SDLC metrics from git history
	@node scripts/metrics.mjs

handoff: ## progress file for a work item: make handoff id=0002
	@./scripts/handoff.sh "$(id)"

worktree: ## parallel session: make worktree name=feature-x
	@./scripts/worktree.sh "$(name)"

rollback: ## rehearse rollback: make rollback env=staging
	@./scripts/rollback.sh "$(env)"

triage: ## AI triage of out/build.log (claude -p)
	@./scripts/triage-build.sh
