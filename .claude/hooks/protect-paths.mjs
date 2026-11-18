#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit|NotebookEdit): block edits to
//   - frozen + generated code (.claude/protected-paths.txt)
//   - guardrails: hooks, settings, CI, review policy, evals, checks (.claude/guardrail-paths.txt)
// An agent must never be able to weaken the checks that grade its own work.
import { input, relPath, block, readList, matchList } from './lib.mjs';

const { tool_input: ti = {} } = input();
const file = relPath(ti.file_path || ti.notebook_path);
if (!file) process.exit(0);

if (file.startsWith('..')) {
  block(`${ti.file_path} is outside the project.`, 'work inside the repo; ask a human for anything else.');
}

const frozen = matchList(file, readList('protected-paths.txt'));
if (frozen) {
  block(
    `${file} is protected (${frozen}).`,
    frozen.includes('generated')
      ? 'change the generator input (src/routes.mjs) and run `make gen` instead of editing output.'
      : 'frozen code needs an intent.md and code-owner sign-off. Stop and tell the human.',
  );
}

const guard = matchList(file, readList('guardrail-paths.txt'));
if (guard) {
  block(
    `${file} is a guardrail (${guard}): agents cannot change the rules that check their work.`,
    'describe the change you want in your summary or a PR comment; a human edits it and CODEOWNERS routes review to platform/tech lead.',
  );
}
process.exit(0);
