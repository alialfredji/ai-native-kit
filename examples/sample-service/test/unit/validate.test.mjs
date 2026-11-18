import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from '../../src/lib/validate.mjs';

const schema = { sku: { type: 'string', required: true, max: 4 }, qty: { type: 'number' } };

test('accepts a valid body', () => {
  assert.deepEqual(validate(schema, { sku: 'A1', qty: 2 }), { ok: true, errors: [] });
});

test('rejects unknown fields', () => {
  const r = validate(schema, { sku: 'A1', admin: true });
  assert.equal(r.ok, false);
  assert.match(r.errors.join(), /unknown field: admin/);
});

test('rejects missing required, wrong type, too long', () => {
  assert.match(validate(schema, {}).errors.join(), /missing field: sku/);
  assert.match(validate(schema, { sku: 1 }).errors.join(), /sku must be string/);
  assert.match(validate(schema, { sku: 'TOOLONG' }).errors.join(), /exceeds 4/);
});

test('rejects non-object bodies', () => {
  for (const b of [null, [], 'x', 3]) assert.equal(validate(schema, b).ok, false);
});
