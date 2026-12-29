export type PaymentPart = 'full' | 'half' | 'rest';

/**
 * What the customer can choose to pay. The first time it is everything or half
 * (rounded up to a whole pound). After that it is whatever is left.
 */
export function paymentOptions(total: number, paid: number): { part: PaymentPart; amount: number }[] {
  const left = Math.round((total - paid) * 100) / 100;
  if (left <= 0) return [];
  if (paid > 0) return [{ part: 'rest', amount: left }];
  return [
    { part: 'full', amount: left },
    { part: 'half', amount: Math.min(left, Math.ceil(total / 2)) },
  ];
}
