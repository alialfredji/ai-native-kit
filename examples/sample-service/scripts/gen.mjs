// Generates src/generated/routes.gen.json (route manifest for docs/gateway config).
// Never edit the output by hand: run `make gen`.
import { writeFileSync, mkdirSync } from 'node:fs';
import { routes } from '../src/routes.mjs';

const manifest = routes.map(({ method, path, auth, audit, schema }) => ({
  method,
  path,
  auth,
  audit,
  fields: schema ? Object.keys(schema) : [],
}));

mkdirSync(new URL('../src/generated/', import.meta.url), { recursive: true });
writeFileSync(
  new URL('../src/generated/routes.gen.json', import.meta.url),
  JSON.stringify({ _generated: 'by scripts/gen.mjs, do not edit', routes: manifest }, null, 2) + '\n',
);
process.stdout.write(`gen ok (${manifest.length} routes)\n`);
