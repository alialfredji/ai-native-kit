// Zero-dependency formatter: trailing whitespace, final newline, no tabs in .mjs.
// Swap for prettier/biome when you add dependencies. Usage: node scripts/format.mjs <files...>
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

let changed = 0;
for (const file of process.argv.slice(2)) {
  if (!existsSync(file) || !/\.(mjs|js|json|md|ya?ml|sh)$/.test(file)) continue;
  const before = readFileSync(file, 'utf8');
  let after = before.replace(/[ \t]+$/gm, '');
  if (file.endsWith('.mjs')) after = after.replace(/^\t+/gm, (t) => '  '.repeat(t.length));
  if (!after.endsWith('\n')) after += '\n';
  if (after !== before) {
    writeFileSync(file, after);
    changed++;
  }
}
process.stdout.write(`format ok (${changed} changed)\n`);
