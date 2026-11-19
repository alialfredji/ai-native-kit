#!/usr/bin/env node
// PreToolUse(Bash): close the shell route around the Edit/Write guards.
// A heuristic supplement, not a sandbox: the same effect can be reached other ways,
// which is why CODEOWNERS + CI (evaluated from the base branch) remain the real enforcement.
import { input, block, readList } from './lib.mjs';

const cmd = String(input().tool_input?.command ?? '');

// 1. Bypassing git hooks.
if (/\bgit\b[^|;&]*\s(--no-verify|-n)\b/.test(cmd) && /\bgit\s+(commit|push|merge|am)\b/.test(cmd)) {
  block('skipping git hooks (--no-verify) is not allowed.', 'fix what the hook reports; if the hook is wrong, tell the human.');
}
if (/\bgit\s+config\b.*\bcore\.hooksPath\b/.test(cmd)) {
  block('changing core.hooksPath disables commit checks.', 'ask a human.');
}
if (/disableAllHooks/.test(cmd)) {
  block('disabling Claude hooks is not allowed.', 'ask a human.');
}

// 2. Human-only steps: importing and applying the team's onboarding decisions.
if (/ai-onboard-(apply|import)\b|onboarding\.mjs\s+(apply|import)\b/.test(cmd)) {
  block('importing/applying onboarding decisions is a human step (it records team decisions and edits policy).', 'ask the human to run `make -f ai/ai.mk ai-onboard-import` and `make -f ai/ai.mk ai-onboard-apply` in their terminal, then continue with /confirm.');
}

// 3. Writing to frozen code or guardrails through the shell.
const WRITE = /(>>?|\btee\b|\bsed\s+-i|\bperl\s+-[a-z]*i|\bmv\b|\bcp\b|\brm\b|\bchmod\b|\btruncate\b|\bln\b|\binstall\b|\bgit\s+(checkout|restore)\b|\bwriteFile|\bopen\([^)]*['"]w)/;
const lists = [...readList('protected-paths.txt'), ...readList('guardrail-paths.txt')];
if (WRITE.test(cmd)) {
  for (const p of lists) {
    const needle = p.replace(/\*\*$/, '').replace(/\/$/, '');
    if (needle && cmd.includes(needle)) {
      block(`this command looks like it writes to ${p}, which agents cannot change.`, 'describe the change for a human instead.');
    }
  }
}
process.exit(0);
