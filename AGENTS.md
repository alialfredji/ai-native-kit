# AGENTS.md: ai-native-kit (developing the kit itself)

This repo builds the installer. The product is `kit/` + `bin/`. `examples/` are generated: never hand-edit
them, change `kit/` or `dev/overlays/` and run `make examples`.

## Commands
| Need | Command |
|---|---|
| All tests (installer, scripts, example verify, drills, watcher) | `make test` |
| Regenerate examples | `make examples` |
| Try an install | `node bin/ai-native.mjs init /tmp/x --profile service --stack node --agents claude` |

## Rules
- Zero runtime dependencies in `bin/` and `kit/` (Node 20 stdlib, Python 3.8 stdlib).
- Anything rendered into a project must leave no `{{PLACEHOLDER}}` (tested).
- Kit-owned files go under `ai/`, `.claude/`, `.githooks/`, `.github/workflows/`; project knowledge under root/`docs/`.
- A new guardrail path must be added to `kit/core/ai/policy/guardrail-paths.txt` and to the hook tests.
- Keep AGENTS.md template under ~100 lines when rendered. Specific procedures go in skills.
- No long dashes in prose.
