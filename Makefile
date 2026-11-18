# Kit development. The installable product is kit/ + bin/.
.PHONY: test examples check
test: ## installer + scripts + example verify + factory drills + maintain watcher
	node --test --test-reporter=spec test/*.test.mjs
	node --test --test-reporter=dot kit/factory/ai/factory/controller.test.mjs
	python3 -m unittest discover -s kit/core/ai/maintain -p 'test_*.py' -q
examples: ## regenerate examples/ from kit + overlays
	node dev/build-examples.mjs
check: examples test ## what CI runs
