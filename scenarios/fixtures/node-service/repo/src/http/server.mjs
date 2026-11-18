import http from 'node:http';
import { createOrder } from '../domain/orders.mjs';
import { client } from '../generated/api-client.mjs';

export function handler(req, res) {
  if (req.method === 'POST' && req.url === '/orders') {
    const order = createOrder({ account: req.headers['x-user'], items: [{ price: 10, qty: 1 }] });
    client.track('order_created');
    res.writeHead(201, { 'content-type': 'application/json' });
    return res.end(JSON.stringify(order));
  }
  res.writeHead(404).end();
}

if (import.meta.url === `file://${process.argv[1]}`) http.createServer(handler).listen(3000);
