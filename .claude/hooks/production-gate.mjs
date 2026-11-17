#!/usr/bin/env node
// PreToolUse(Bash): the agent can act up to the production gate and cannot pass it.
//  - deploy + production without RELEASE_APPROVAL  -> block
//  - push to main/master, force push              -> block (agent output always arrives as a PR)
// Same logic as the playbook's jq example (docs/GATES.md), in node so it runs anywhere.
import { input, block } from './lib.mjs';

const cmd = String(input().tool_input?.command ?? '');

if (/deploy/i.test(cmd) && /prod(uction)?\b/i.test(cmd) && !process.env.RELEASE_APPROVAL) {
  block(
    'production deploys need release-manager authorization.',
    'prepare the release (changelog, PR, artifacts) and ask the release manager to approve via the `production` environment in CI.',
  );
}
if (/\bgit\s+push\b/.test(cmd) && /(\s|:)(main|master)\b/.test(cmd)) {
  block('agents never push to main.', 'push a branch and open a PR: `git push -u origin HEAD && gh pr create`.');
}
if (/\bgit\s+push\b.*(--force\b|-f\b)/.test(cmd) && !/--force-with-lease/.test(cmd)) {
  block('force push is not allowed.', 'use --force-with-lease on your own feature branch, or ask a human.');
}
if (/\brm\s+-rf?\s+(\/|~|\$HOME)(\s|$)/.test(cmd)) {
  block('destructive rm on home/root.', 'never. Ask a human.');
}
process.exit(0);
