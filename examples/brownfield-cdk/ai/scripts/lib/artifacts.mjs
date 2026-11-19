// Shared helpers for reading intent/NNNN-*/ artifacts.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const INTENT_DIR = join(ROOT, 'intent');

export function frontmatter(file) {
  if (!existsSync(file)) return null;
  const m = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z_]+):\s*(.*?)\s*(#.*)?$/);
    if (kv) out[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return out;
}

export function workItems() {
  if (!existsSync(INTENT_DIR)) return [];
  return readdirSync(INTENT_DIR)
    .filter((d) => /^\d{4}-/.test(d))
    .sort()
    .map((d) => ({ id: d.slice(0, 4), dir: join(INTENT_DIR, d), name: d }));
}

export function findWork(id) {
  return workItems().find((w) => w.id === id.padStart(4, '0'));
}

// Paths listed in backticks under "## Files to change" in plan.md (tier B/C) or brief.md (tier A).
export function planFileFor(dir) {
  for (const f of ['plan.md', 'brief.md']) if (existsSync(join(dir, f))) return join(dir, f);
  return null;
}

export function plannedFiles(planFile) {
  const text = readFileSync(planFile, 'utf8');
  const section = text.split(/^## Files to change\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  return [...section.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
}

export function matchesPlanned(file, planned) {
  return planned.some((p) => (p.endsWith('/') || p.endsWith('/**') ? file.startsWith(p.replace(/\*\*$/, '')) : file === p));
}
