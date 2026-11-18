#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit): during a bug fix the failing test is locked.
// /fix-bug writes the test path(s) to .claude/state/test-lock after committing the failing test.
// Remove the lock (rm .claude/state/test-lock) only when the fix is merged or abandoned.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { input, relPath, block, PROJECT } from './lib.mjs';

const data = input();
const lockFile = join(PROJECT, '.claude/state/test-lock');
if (!existsSync(lockFile)) process.exit(0);

const locked = readFileSync(lockFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
const file = relPath(data.tool_input?.file_path);
if (locked.includes(file)) {
  block(
    `${file} is the locked failing test for the current bug fix. Fix the code, not the test.`,
    'if the test itself is wrong, stop and ask the human to remove .claude/state/test-lock.',
  );
}
process.exit(0);
