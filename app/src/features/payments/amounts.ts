import type { PaymentMethod } from './queries';

export type PaymentPlan = 'full' | 'deposit';

export const VODAFONE_CASH_FEE_PERCENT = 1;

/** What the method adds to the order's total, as a whole pound. The same for both plans. */
export function paymentFee(method: PaymentMethod, total: number): number {
  return method === 'vodafone_cash' ? Math.round((total * VODAFONE_CASH_FEE_PERCENT) / 100) : 0;
}

/** What to transfer now for each plan, before any payment fee. Half is rounded up to a whole pound. */
export function amountDue(plan: PaymentPlan, total: number): number {
  return plan === 'full' ? total : Math.min(total, Math.ceil(total / 2));
}
