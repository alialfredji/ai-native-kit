import { gross } from '../../shared/src/price.mjs';
// The storefront never imports packages/api directly; it calls the HTTP API.
export const lineTotal = (netPrice, qty) => gross(netPrice) * qty;
