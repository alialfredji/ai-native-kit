import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineTotal } from '../src/cart.mjs';
test('line total', () => assert.equal(lineTotal(100, 3), 375));
