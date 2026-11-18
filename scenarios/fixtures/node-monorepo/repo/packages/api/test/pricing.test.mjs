import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote } from '../src/pricing.mjs';
test('quote totals gross', () => assert.equal(quote({ sku: 'a', price: 100, qty: 2 }).total, 250));
