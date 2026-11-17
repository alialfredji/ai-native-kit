import { test } from 'node:test';
import assert from 'node:assert/strict';
import { log, redact, setSink } from '../../src/lib/log.mjs';
import { audit } from '../../src/lib/audit.mjs';

test('redact removes PII fields at any depth', () => {
  const out = redact({ email: 'a@b.se', user: { phone: '070', id: 7 }, list: [{ name: 'x' }] });
  assert.deepEqual(out, { email: '[REDACTED]', user: { phone: '[REDACTED]', id: 7 }, list: [{ name: '[REDACTED]' }] });
});

test('log never emits PII', () => {
  const lines = [];
  setSink((l) => lines.push(l));
  log('info', 'signup', { email: 'a@b.se', plan: 'pro' });
  assert.doesNotMatch(lines[0], /a@b\.se/);
  assert.match(lines[0], /"plan":"pro"/);
});

test('audit requires actor and resource', () => {
  setSink(() => {});
  assert.throws(() => audit('x.changed', { resource: 'r' }), /actor/);
  assert.throws(() => audit('x.changed', { actor: 'u' }), /resource/);
  assert.doesNotThrow(() => audit('x.changed', { actor: 'u', resource: 'r' }));
});
