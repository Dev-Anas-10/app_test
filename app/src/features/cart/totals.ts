import type { Cart } from './cart';

export const MAX_QUANTITY = 50;

/** The cart's totals. Only available products with a known price count. */
export function calculateTotals({ items, pricing }: Pick<Cart, 'items' | 'pricing'>) {
  const subtotal = items
    .filter((item) => item.available)
    .reduce((sum, item) => sum + item.quantity * (item.priceEgp ?? 0), 0);
  const serviceFee = Math.round((subtotal * pricing.service_fee_percent) / 100);
  return { subtotal, serviceFee, total: subtotal + serviceFee + pricing.shipping_fee_egp };
}
