// Work: 0001 (intent/0001-health-version). Proving test from plan.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { routes } from '../../src/routes.mjs';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

test('GET /health returns status ok and the package version', () => {
  const health = routes.find((r) => r.method === 'GET' && r.path === '/health');
  const out = health.handler({});
  assert.equal(out.status, 200);
  assert.deepEqual(out.body, { status: 'ok', version: pkg.version });
});
