// Regenerates examples/ from the kit + overlays, so the examples always show what `ai-native init` produces.
//   node dev/build-examples.mjs
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const cli = join(ROOT, 'bin/ai-native.mjs');
const run = (...a) => execFileSync(process.execPath, [cli, ...a], { encoding: 'utf8' });
const patch = (file, from, to) => {
  const s = readFileSync(file, 'utf8');
  if (!s.includes(from)) throw new Error(`patch target not found in ${file}: ${from.slice(0, 40)}`);
  writeFileSync(file, s.replace(from, to));
};

// 1. Greenfield service, all agents, factory on: the reference example.
const sample = join(ROOT, 'examples/sample-service');
rmSync(sample, { recursive: true, force: true });
run('init', sample, '--name', 'sample-service', '--profile', 'service', '--mode', 'greenfield', '--stack', 'node', '--agents', 'claude,codex,cursor,copilot', '--factory');
cpSync(join(ROOT, 'dev/overlays/sample-service'), sample, { recursive: true });
const agents = join(sample, 'AGENTS.md');
patch(agents, 'TODO(profile): entry points, main modules, where business rules live.',
  '`src/server.mjs` (http) → `src/app.mjs` (routing, auth check, validation, errors) → `src/routes.mjs` (handlers,\n' +
  'each with explicit `auth`, `schema`, `audit`). Shared: `src/lib/` (log redacts PII, audit, validate). Auth at the\n' +
  'gateway (ADR-0004). Frozen: `src/legacy/v1`. Generated: `src/generated` (`npm run gen`). Zero deps (ADR-0005).');
patch(agents, '<!-- Add one line when an agent makes the same mistake twice (/learn). -->',
  '<!-- Add one line when an agent makes the same mistake twice (/learn). -->\n' +
  '- Node test runner: pass files explicitly (globs in package.json), directory args differ across Node versions.\n' +
  '- `fetch` in integration tests needs `127.0.0.1`, not `localhost` (IPv6 resolution on CI).\n' +
  '- Log only via `src/lib/log.mjs`; never `console.*` in `src/` (lint enforces).');
// Render the demo onboarding round so the review page can be opened straight from the example.
execFileSync(process.execPath, [join(sample, 'ai/scripts/onboarding.mjs'), 'render'], { cwd: sample, encoding: 'utf8' });
const adr = join(sample, 'docs/adr/README.md');
writeFileSync(adr, readFileSync(adr, 'utf8').trimEnd() + '\n| [0004](0004-auth-at-the-gateway.md) | Authentication happens at the API gateway | accepted |\n| [0005](0005-zero-runtime-dependencies.md) | Zero runtime dependencies | accepted |\n');

// 2. Brownfield AWS CDK repo: shows what init does to an existing project (no overwrites, conflicts parked).
const cdk = join(ROOT, 'examples/brownfield-cdk');
rmSync(cdk, { recursive: true, force: true });
cpSync(join(ROOT, 'dev/overlays/brownfield-cdk-before'), cdk, { recursive: true });
run('init', cdk, '--name', 'orders-infra', '--profile', 'service', '--mode', 'brownfield', '--stack', 'aws-cdk', '--agents', 'claude,codex');
process.stdout.write('examples rebuilt\n');
