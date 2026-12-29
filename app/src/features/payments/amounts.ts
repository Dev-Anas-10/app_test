export type PaymentPlan = 'full' | 'deposit';

/** What to transfer now for each plan. Half is rounded up to a whole pound. */
export function amountDue(plan: PaymentPlan, total: number): number {
  return plan === 'full' ? total : Math.min(total, Math.ceil(total / 2));
}
