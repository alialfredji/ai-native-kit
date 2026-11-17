#!/usr/bin/env node
// SessionStart: stdout is added to Claude's context. Give it the board, not the history.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PROJECT } from './lib.mjs';

const out = [];
try {
  out.push('Work items (make status):', execFileSync(process.execPath, [join(PROJECT, 'scripts/status.mjs')], { encoding: 'utf8' }));
} catch {}
if (existsSync(join(PROJECT, '.claude/state/test-lock'))) {
  out.push('A bug-fix test lock is active (.claude/state/test-lock): fix code, not the locked test.');
}
process.stdout.write(out.join('\n'));
