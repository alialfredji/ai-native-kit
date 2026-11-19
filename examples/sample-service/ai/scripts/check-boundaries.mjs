// Enforces module boundaries from ai/policy/boundaries.json (forbidden import edges).
// Zero-dependency and approximate: handles ES imports, require(), dynamic import(), Python imports.
// For large TS repos prefer dependency-cruiser; keep the same policy file as the source of truth.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, normalize } from 'node:path';
import { matchGlob } from './lib/glob.mjs';
import { ROOT } from './lib/artifacts.mjs';
import { isMain } from './lib/main.mjs';

const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'cdk.out', '.venv', 'venv', '__pycache__', 'ai']);
const EXT = /\.(m?[jt]sx?|cjs|py)$/;

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n) || n.startsWith('.')) continue;
    const p = join(dir, n);
    statSync(p).isDirectory() ? walk(p, acc) : EXT.test(n) && acc.push(p);
  }
  return acc;
}

export function importsOf(file, text) {
  const specs = [];
  for (const m of text.matchAll(/(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\s*\(\s*|^import\s+)['"]([^'"]+)['"]/gm)) specs.push(m[1]);
  if (file.endsWith('.py')) {
    for (const m of text.matchAll(/^\s*from\s+([.\w]+)\s+import|^\s*import\s+([\w.]+)/gm)) specs.push((m[1] || m[2]).replace(/\./g, '/'));
  }
  return specs.map((s) => (s.startsWith('.') ? normalize(join(dirname(file), s)) : s));
}

export function violations(policy, files) {
  const out = [];
  for (const abs of files) {
    const rel = relative(ROOT, abs);
    const rules = policy.rules.filter((r) => matchGlob(rel, r.from));
    if (!rules.length) continue;
    for (const spec of importsOf(abs, readFileSync(abs, 'utf8'))) {
      const target = spec.startsWith('/') ? relative(ROOT, spec) : spec;
      for (const r of rules) {
        const toGlob = r.to.replace(/\*\*$/, '');
        if (matchGlob(target, r.to) || target.startsWith(toGlob) || matchGlob(target + '.js', r.to)) out.push(`${rel} imports ${target}: ${r.why}`);
      }
    }
  }
  return out;
}

function main() {
  const file = join(ROOT, 'ai/policy/boundaries.json');
  if (!existsSync(file)) return process.stdout.write('boundaries: no policy\n');
  const policy = JSON.parse(readFileSync(file, 'utf8'));
  const v = violations(policy, walk(ROOT));
  if (v.length) {
    process.stderr.write(`boundaries FAILED\n${v.map((x) => '  - ' + x).join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(`boundaries ok (${policy.rules.length} rules)\n`);
}

if (isMain(import.meta.url)) main();
