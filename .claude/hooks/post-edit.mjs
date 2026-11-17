#!/usr/bin/env node
// PostToolUse(Edit|Write|MultiEdit): format + lint ONLY the changed file. Fast by design.
// Heavy checks (full suite) run at commit (.githooks) and PR (CI) time.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { input, relPath, PROJECT } from './lib.mjs';

const file = relPath(input().tool_input?.file_path);
if (!file || file.startsWith('..')) process.exit(0);

const run = (script) => execFileSync(process.execPath, [join(PROJECT, 'scripts', script), file], { cwd: PROJECT, stdio: 'pipe' });

try {
  run('format.mjs');
  if (file.endsWith('.mjs')) run('lint.mjs');
} catch (e) {
  process.stderr.write(`lint failed for ${file}. Fix before continuing:\n${e.stderr || e.stdout}`);
  process.exit(2); // PostToolUse exit 2: feedback goes to Claude
}
process.exit(0);
