# Project Makefile. Kit targets come from ai/ai.mk; stack commands from ai/stack.mk.
include ai/ai.mk

.PHONY: setup build test itest e2e lint policy verify status
setup: ai-setup ## install git hooks
build: ai-build
test: ai-test
itest: ai-itest
e2e: ai-e2e
lint: ai-lint
policy: ai-policy
verify: ai-verify ## everything; required before "done"
status: ai-status
help: ai-help
