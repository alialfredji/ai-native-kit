#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit|NotebookEdit): block edits to frozen and generated paths.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { input, relPath, block, PROJECT } from './lib.mjs';

const { tool_input: ti = {} } = input();
const file = relPath(ti.file_path || ti.notebook_path);
const patterns = readFileSync(join(PROJECT, '.claude/protected-paths.txt'), 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'));

for (const p of patterns) {
  const prefix = p.replace(/\*\*$/, '');
  if (file === p || file.startsWith(prefix)) {
    block(
      `${file} is protected (${p}).`,
      prefix.includes('generated')
        ? 'change the generator input (src/routes.mjs) and run `make gen` instead of editing output.'
        : 'frozen code needs an intent.md and code-owner sign-off. Stop and tell the human.',
    );
  }
}
process.exit(0);
