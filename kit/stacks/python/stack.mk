# python stack
AI_BUILD = python -m compileall -q src 2>/dev/null || true; if command -v mypy >/dev/null; then mypy src; fi
AI_TEST = python -m pytest -q -m "not integration"
AI_ITEST = python -m pytest -q -m integration || [ $$? -eq 5 ]
AI_LINT = ruff check . && ruff format --check .
AI_CHECK_FILE = @f="$(FILE)"; case "$$f" in *.py) ruff format "$$f" && ruff check "$$f";; esac
