#!/usr/bin/env node
// Stop hook: verification is part of "done", and the agent cannot fake it.
// Delegates to ai/scripts/verify-gate.mjs, which re-runs `make -f ai/ai.mk ai-verify` itself when the code
// tree changed since the last pass it recorded. Agent-written claims do not count.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { input, PROJECT } from './lib.mjs';

const data = input({ failClosed: false });
if (data.stop_hook_active) process.exit(0); // never loop

const r = spawnSync(process.execPath, [join(PROJECT, 'ai/scripts/verify-gate.mjs'), 'check'], {
  cwd: PROJECT,
  encoding: 'utf8',
  timeout: 175_000,
});
if (r.status === 0) process.exit(0);
if (r.error || r.status === null) {
  // Not a git repo or the gate timed out: tell Claude, do not silently pass.
  process.stderr.write(`verify gate could not complete (${r.error?.message ?? 'timeout'}). Run the verify command (AGENTS.md) and show the output.\n`);
  process.exit(2);
}
process.stderr.write(r.stderr);
process.exit(2);
