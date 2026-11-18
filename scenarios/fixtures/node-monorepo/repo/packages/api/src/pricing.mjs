import { gross } from '../../shared/src/price.mjs';
import { schema } from './__generated__/schema.mjs';
// price = net price (before VAT) as stored in the catalogue
export function quote(item) {
  if (!schema.item.required.every((k) => k in item)) throw new Error('invalid item');
  return { price: item.price, total: gross(item.price) * item.qty };
}
