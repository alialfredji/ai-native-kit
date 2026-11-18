# ai/stack.mk: your stack commands (aws-cdk). Edit freely.
# aws-cdk stack (TypeScript). cdk-nag recommended: add it to your app and it runs inside synth.
AI_BUILD = npm run -s build --if-present && npx cdk synth -q
AI_TEST = npm test --silent
AI_ITEST = @echo "itest: deploy to an ephemeral dev stage in CI if needed"
AI_LINT = npm run -s lint --if-present
AI_POLICY_EXTRA = @if grep -rn "RemovalPolicy.DESTROY" lib bin 2>/dev/null | grep -v test; then echo "policy: RemovalPolicy.DESTROY found; needs tier C sign-off" >&2; exit 1; fi
AI_CHECK_FILE = @f="$(FILE)"; case "$$f" in *.ts) if [ -x node_modules/.bin/eslint ]; then node_modules/.bin/eslint "$$f"; fi;; esac
