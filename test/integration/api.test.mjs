// Integration: boots the real server on a random port and exercises it over HTTP.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../../src/server.mjs';
import { setSink } from '../../src/lib/log.mjs';
import { _resetForTests } from '../../src/routes.mjs';

let server;
let base;
const logs = [];

before(async () => {
  setSink((l) => logs.push(l));
  _resetForTests();
  server = await start(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (path, body, headers = {}) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('GET /health is public', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('POST /orders requires gateway auth', async () => {
  const res = await post('/orders', { sku: 'BILLY', quantity: 1 });
  assert.equal(res.status, 401);
});

test('POST /orders rejects unknown fields', async () => {
  const res = await post('/orders', { sku: 'BILLY', quantity: 1, price: 0 }, { 'x-gateway-user': 'u1' });
  assert.equal(res.status, 400);
  assert.match(JSON.stringify(await res.json()), /unknown field: price/);
});

test('POST /orders creates an order and emits an audit event', async () => {
  const res = await post('/orders', { sku: 'BILLY', quantity: 2 }, { 'x-gateway-user': 'u1' });
  assert.equal(res.status, 201);
  const order = await res.json();
  assert.equal(order.quantity, 2);
  assert.ok(logs.some((l) => l.includes('"level":"audit"') && l.includes(`order:${order.id}`)));
});

test('unknown route is 404', async () => {
  assert.equal((await fetch(base + '/nope')).status, 404);
});
