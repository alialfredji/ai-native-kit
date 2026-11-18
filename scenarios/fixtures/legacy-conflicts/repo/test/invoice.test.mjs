import { test } from 'node:test';
import assert from 'node:assert/strict';
import { invoice } from '../src/invoice.mjs';
test('swedish VAT', () => assert.equal(invoice(100, 'SE').vat, 25));
