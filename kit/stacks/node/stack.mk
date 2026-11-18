# node stack: match these to your package.json scripts.
AI_BUILD = npm run -s build --if-present
AI_TEST = npm test --silent
AI_ITEST = npm run -s test:integration --if-present
AI_LINT = npm run -s lint --if-present
AI_CHECK_FILE = @f="$(FILE)"; case "$$f" in *.js|*.mjs|*.cjs|*.ts|*.tsx|*.jsx) \
  if [ -x node_modules/.bin/prettier ]; then node_modules/.bin/prettier --log-level warn --write "$$f"; fi; \
  if [ -x node_modules/.bin/eslint ]; then node_modules/.bin/eslint "$$f"; fi;; esac
