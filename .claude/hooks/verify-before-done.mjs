#!/usr/bin/env node
// Stop hook: verification is part of "done".
// If src/ or test/ changed since the last successful `make verify`, Claude may not stop yet.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { input, PROJECT } from './lib.mjs';

const data = input();
if (data.stop_hook_active) process.exit(0); // never loop

let changed = [];
try {
  changed = execFileSync('git', ['status', '--porcelain'], { cwd: PROJECT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\n')
    .map((l) => l.slice(3).trim())
    .filter((f) => /^(src|test)\//.test(f) && existsSync(join(PROJECT, f)));
} catch {
  process.exit(0); // not a git repo: nothing to enforce
}
if (!changed.length) process.exit(0);

const stamp = join(PROJECT, '.claude/state/last-verify');
const verifiedAt = existsSync(stamp) ? Number(readFileSync(stamp, 'utf8')) * 1000 : 0;
const stale = changed.filter((f) => statSync(join(PROJECT, f)).mtimeMs > verifiedAt);

if (stale.length) {
  process.stderr.write(
    `Not done yet: ${stale.join(', ')} changed after the last successful verify.\n` +
      'Run `make verify`, fix anything failing, and show the output in your final message.\n',
  );
  process.exit(2);
}
process.exit(0);
