// Shared helpers for Claude Code hooks.
// Contract: hook reads JSON on stdin. Exit 0 = allow. Exit 2 = block; stderr is shown to Claude.
// Every block must explain itself AND show the route to approval (playbook: Stage 5).
// Security hooks FAIL CLOSED: unreadable input blocks instead of allowing.
import { readFileSync, existsSync } from 'node:fs';
import { relative, isAbsolute, join } from 'node:path';

export const PROJECT = process.env.CLAUDE_PROJECT_DIR || process.cwd();

export function input({ failClosed = true } = {}) {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf8');
    return JSON.parse(raw || '{}');
  } catch {
    if (failClosed) block('hook input was unreadable, so this action is refused (fail closed).', 'retry; if it persists, ask a human to check the hook.');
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

// Reads a path list from ai/policy (one pattern per line, # comments, trailing ** = subtree).
export function readList(name) {
  const file = join(PROJECT, 'ai/policy', name);
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

export function matchList(file, patterns) {
  const f = file.replace(/^\.\//, '');
  return patterns.find((p) => {
    const prefix = p.replace(/\*\*$/, '');
    return p.endsWith('**') ? f.startsWith(prefix) : f === p;
  });
}
