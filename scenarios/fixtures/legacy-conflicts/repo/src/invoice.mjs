import { vatRate } from '../legacy/billing/vat.mjs';
export function invoice(amount, country) {
  return { amount, vat: Math.round(amount * vatRate(country)) };
}
