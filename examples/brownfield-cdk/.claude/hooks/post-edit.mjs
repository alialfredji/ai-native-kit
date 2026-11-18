#!/usr/bin/env node
// PostToolUse(Edit|Write|MultiEdit): fast format + lint of ONLY the changed file.
// The command comes from ai/config.json check_file_cmd (stack pack default: make -s -f ai/ai.mk ai-check-file FILE={file}).
// Heavy checks (full suite) run at commit (.githooks), at Stop (verify gate) and in CI.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { input, relPath, PROJECT } from './lib.mjs';

const file = relPath(input({ failClosed: false }).tool_input?.file_path);
if (!file || file.startsWith('..') || !existsSync(join(PROJECT, file))) process.exit(0);

let cmd = 'make -s -f ai/ai.mk ai-check-file FILE={file}';
try {
  cmd = JSON.parse(readFileSync(join(PROJECT, 'ai/config.json'), 'utf8')).check_file_cmd ?? cmd;
} catch {}
const r = spawnSync('bash', ['-c', cmd.replaceAll('{file}', JSON.stringify(file))], { cwd: PROJECT, encoding: 'utf8', timeout: 60_000 });
if (r.status !== 0) {
  process.stderr.write(`check failed for ${file}. Fix before continuing:\n${(r.stdout + r.stderr).slice(-3000)}`);
  process.exit(2); // PostToolUse exit 2: feedback goes to Claude
}
process.exit(0);
