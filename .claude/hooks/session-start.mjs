#!/usr/bin/env node
// SessionStart: stdout is added to Claude's context. Give it the board and the handoffs,
// not the history: work items, any progress.md "Next" steps, active locks, where tools live.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PROJECT } from './lib.mjs';

const out = [];
try {
  out.push('Work items (make status):', execFileSync(process.execPath, [join(PROJECT, 'scripts/status.mjs')], { encoding: 'utf8' }));
} catch {}

const intentDir = join(PROJECT, 'intent');
if (existsSync(intentDir)) {
  for (const d of readdirSync(intentDir)) {
    const p = join(intentDir, d, 'progress.md');
    if (!existsSync(p)) continue;
    const text = readFileSync(p, 'utf8');
    const next = text.split(/^## Next.*$/m)[1]?.split(/^## /m)[0]?.trim();
    if (next) out.push(`Handoff ${d} (read intent/${d}/progress.md before continuing). Next:\n${next}`);
  }
}
if (existsSync(join(PROJECT, '.claude/state/test-lock'))) {
  out.push('A bug-fix test lock is active (./scripts/test-lock.sh status): fix code, not the locked test.');
}
out.push('Tools and commands available to you: docs/TOOLS.md. Domain terms: GLOSSARY.md. Decisions: docs/adr/.');
process.stdout.write(out.join('\n') + '\n');
