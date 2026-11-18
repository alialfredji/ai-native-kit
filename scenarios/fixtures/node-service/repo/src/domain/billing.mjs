// account = the billing account (the company that pays the invoice)
export function invoiceFor(order, account) {
  return { account, amount: order.total, currency: 'SEK' };
}
