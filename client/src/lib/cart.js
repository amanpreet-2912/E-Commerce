/** Totals for a list of { product, quantity } lines. */
export function cartTotals(items = []) {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const mrpTotal = items.reduce((s, i) => s + Math.max(i.product.mrp || 0, i.product.price) * i.quantity, 0);
  return { subtotal, savings: mrpTotal - subtotal, count: items.reduce((n, i) => n + i.quantity, 0) };
}
