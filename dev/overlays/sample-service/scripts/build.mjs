// "Build" for a zero-dep ESM service: syntax-check and import every module.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = fileURLToPath(new URL('../src', import.meta.url));
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.mjs') && !p.endsWith('server.mjs')) files.push(p);
  }
})(src);

for (const f of files) await import(pathToFileURL(f));
process.stdout.write(`build ok (${files.length} modules)\n`);
