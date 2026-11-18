import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOrder, canCancel } from '../src/domain/orders.mjs';

test('order total is in minor units', () => {
  assert.equal(createOrder({ account: 'u1', items: [{ price: 12.5, qty: 2 }] }).total, 2500);
});
test('only placed orders can be cancelled', () => {
  assert.equal(canCancel({ status: 'placed' }), true);
  assert.equal(canCancel({ status: 'shipped' }), false);
});
