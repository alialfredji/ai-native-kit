# Kit development. The installable product is kit/ + bin/.
.PHONY: test examples check scenarios scenarios-live
test: ## installer + scripts + example verify + factory drills + maintain watcher
	node --test --test-reporter=spec test/*.test.mjs
	node --test --test-reporter=dot kit/factory/ai/factory/controller.test.mjs
	python3 -m unittest discover -s kit/core/ai/maintain -p 'test_*.py' -q
examples: ## regenerate examples/ from kit + overlays
	node dev/build-examples.mjs
check: examples test ## what CI runs
scenarios: ## deterministic scenario matrix (no model calls)
	node scenarios/run.mjs
scenarios-live: ## real agent runs (needs claude login or ANTHROPIC_API_KEY): make scenarios-live trials=3 team=oracle
	node scenarios/run.mjs --live --trials $(or $(trials),1) --team $(or $(team),oracle)
