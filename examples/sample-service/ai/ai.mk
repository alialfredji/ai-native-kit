# ai/ai.mk: AI-native kit targets (kit-owned machinery; upgrade with `ai-native upgrade`).
# Stack commands live in ai/stack.mk (yours to edit). Every target exits non-zero on failure.
# Greenfield Makefile aliases these as `make verify` etc.; brownfield can call `make -f ai/ai.mk ai-verify`.
SHELL := /bin/bash
.SHELLFLAGS := -eo pipefail -c
-include ai/stack.mk

AI_BUILD ?= @echo "build: not configured (ai/stack.mk)"
AI_TEST ?= @echo "test: not configured (ai/stack.mk)" && false
AI_ITEST ?= @echo "itest: none"
AI_LINT ?= @echo "lint: not configured (ai/stack.mk)"
AI_E2E ?= @echo "e2e: none"
AI_POLICY_EXTRA ?= @true
AI_CHECK_FILE ?= @true

.PHONY: ai-setup ai-help ai-build ai-test ai-itest ai-e2e ai-lint ai-policy ai-hooktest ai-verify ai-check-file \
        ai-factory-test ai-classify ai-status ai-onboard-status ai-onboard-render ai-onboard-import ai-onboard-apply ai-onboard-check ai-onboard-new-round ai-new ai-handoff ai-metrics ai-hotspots ai-mutate ai-eval ai-watch ai-worktree ai-doctor

ai-setup: ## install git hooks, make scripts executable
	git config core.hooksPath .githooks
	chmod +x .githooks/* ai/scripts/*.sh ai/evals/*.sh 2>/dev/null || true
	if [ -d .claude/hooks ]; then chmod +x .claude/hooks/*.mjs && mkdir -p .claude/state; fi
	mkdir -p out
	@echo "setup ok"

ai-help: ## list kit targets
	@grep -hE '^ai-[a-z-]+:.*##' ai/ai.mk | awk -F':.*## ' '{printf "  make %-16s %s\n", $$1, $$2}'

ai-build: ## build / type-check
	$(AI_BUILD)
ai-test: ## fast unit tests
	$(AI_TEST)
ai-itest: ## integration tests
	$(AI_ITEST)
ai-e2e: ## browser journeys (playwright stack)
	$(AI_E2E)
ai-lint: ## lint + format check
	$(AI_LINT)
ai-policy: ## boundaries, pinned actions, project policy checks
	@node ai/scripts/check-boundaries.mjs
	@if [ -d .github/workflows ]; then node ai/scripts/check-actions-pinned.mjs; fi
	$(AI_POLICY_EXTRA)
ai-hooktest: ## the guardrail hooks (and factory drills) are software: test them
	@if [ -d .claude/tests ]; then node --test --test-reporter=dot $$(find .claude/tests -name '*.test.mjs'); else echo "hooktest: no claude adapter"; fi
	@if [ -f ai/factory/controller.test.mjs ]; then node --test --test-reporter=dot ai/factory/controller.test.mjs; fi
	@echo "hooktest ok"
ai-verify: ai-build ai-lint ai-test ai-itest ai-policy ai-hooktest ## everything; required before "done"
	@echo "verify ok"
ai-check-file: ## fast per-file check used by the post-edit hook: make ai-check-file FILE=x
	$(AI_CHECK_FILE)

ai-classify: ## risk tier + required checks for this branch vs main
	@node ai/scripts/classify-change.mjs --base $${BASE:-origin/main}
ai-status: ## stage of every work item
	@node ai/scripts/status.mjs
ai-new: ## new work item: make ai-new name=slug tier=A|B|C
	@./ai/scripts/new-work.sh "$(name)" "$(or $(tier),B)"
ai-handoff: ## handoff file: make ai-handoff id=0002
	@./ai/scripts/handoff.sh "$(id)"
ai-metrics: ## SDLC metrics (git + factory + evals)
	@node ai/scripts/metrics.mjs
ai-hotspots: ## churn x size map (brownfield onboarding)
	@node ai/scripts/hotspots.mjs
ai-mutate: ## mutation check on one file: make ai-mutate file=src/x.ts
	@node ai/scripts/mutate.mjs "$(file)" --test "$(or $(cmd),make -s ai-test)"
ai-eval: ## agent evals (API cost): EVAL_TRIALS=3 make ai-eval
	@./ai/evals/run.sh
ai-watch: ## maintain loop dry-run
	@python3 ai/maintain/watch.py --dry-run
ai-worktree: ## parallel session: make ai-worktree name=feature-x
	@./ai/scripts/worktree.sh "$(name)"
ai-factory-test: ## factory failure drills (fake agents, no cost)
	@node --test --test-reporter=spec ai/factory/controller.test.mjs

ai-onboard-status: ## onboarding phase and next step
	@node ai/scripts/onboarding.mjs status
ai-onboard-render: ## build onboarding/review.html from onboarding/findings.json
	@node ai/scripts/onboarding.mjs validate && node ai/scripts/onboarding.mjs render
ai-onboard-import: ## HUMAN: copy the newest ~/Downloads/onboarding-decisions*.json into onboarding/ (or file=path)
	@node ai/scripts/onboarding.mjs import $(file)
ai-onboard-apply: ## HUMAN: apply accepted structured findings to policy, stack.mk, glossary
	@node ai/scripts/onboarding.mjs apply
ai-onboard-check: ## exit 0 only when onboarding is confirmed and consistent
	@node ai/scripts/onboarding.mjs check
ai-onboard-new-round: ## archive the current round to onboarding/history/ and start again
	@node ai/scripts/onboarding.mjs archive

ai-doctor: ## is this repo set up so agents can thrive?
	@node ai/scripts/doctor.mjs
