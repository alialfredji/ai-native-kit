import { toMinor } from './money.mjs';

// account = the customer's login account (who placed the order)
export function createOrder({ account, items }) {
  if (!account) throw new Error('account required');
  if (!items?.length) throw new Error('at least one item');
  const total = items.reduce((s, i) => s + toMinor(i.price) * i.qty, 0);
  return { account, items, total, status: 'placed' };
}

export function canCancel(order) {
  return order.status === 'placed';
}
