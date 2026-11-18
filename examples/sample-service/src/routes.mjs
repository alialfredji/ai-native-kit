// Route table. Every route declares auth, schema and audit explicitly.
// scripts/check-endpoints.mjs enforces this for every non-GET route.
import { readFileSync } from 'node:fs';
import { audit } from './lib/audit.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const orders = new Map();
let nextId = 1;

export const routes = [
  {
    method: 'GET',
    path: '/health',
    auth: false,
    schema: null,
    audit: false,
    // Work: 0001 (intent/0001-health-version) added `version`.
    handler: () => ({ status: 200, body: { status: 'ok', version: pkg.version } }),
  },
  {
    method: 'POST',
    path: '/orders',
    auth: true,
    audit: true,
    schema: {
      sku: { type: 'string', required: true, max: 64 },
      quantity: { type: 'number', required: true },
      note: { type: 'string', max: 280 },
    },
    handler: ({ body, user }) => {
      if (!Number.isInteger(body.quantity) || body.quantity < 1) {
        return { status: 400, body: { errors: ['quantity must be a positive integer'] } };
      }
      const id = String(nextId++);
      const order = { id, sku: body.sku, quantity: body.quantity, note: body.note ?? null };
      orders.set(id, order);
      audit('order.created', { actor: user, resource: `order:${id}` });
      return { status: 201, body: order };
    },
  },
];

export function _resetForTests() {
  orders.clear();
  nextId = 1;
}
