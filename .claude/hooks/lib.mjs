// Shared helpers for Claude Code hooks.
// Contract: hook reads JSON on stdin. Exit 0 = allow. Exit 2 = block; stderr is shown to Claude.
// Every block must explain itself AND show the route to approval (playbook: Stage 5).
import { readFileSync } from 'node:fs';
import { relative, isAbsolute, join } from 'node:path';

export const PROJECT = process.env.CLAUDE_PROJECT_DIR || process.cwd();

export function input() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

export function relPath(p) {
  if (!p) return '';
  return relative(PROJECT, isAbsolute(p) ? p : join(PROJECT, p));
}

export function block(reason, route) {
  process.stderr.write(`BLOCKED: ${reason}\nRoute to approval: ${route}\n`);
  process.exit(2);
}

export function newContent(ti = {}) {
  const parts = [ti.content, ti.new_string, ...(ti.edits ?? []).map((e) => e.new_string)];
  return parts.filter(Boolean).join('\n');
}
