import type { ItemStatus } from '@/lib/labels';

interface PricedItem {
  status: ItemStatus;
  quantity: number;
  unitPrice: number | null;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Order totals. Only available items count, and the fee is a whole pound. */
export function calculateTotals(
  items: PricedItem[],
  serviceFeePercent: number,
  shippingFee: number,
  paymentFee: number,
) {
  const subtotal = roundMoney(
    items
      .filter((item) => item.status === 'available')
      .reduce((sum, item) => sum + item.quantity * (item.unitPrice ?? 0), 0),
  );
  const serviceFee = Math.round((subtotal * serviceFeePercent) / 100);
  return { subtotal, serviceFee, total: roundMoney(subtotal + serviceFee + shippingFee + paymentFee) };
}
