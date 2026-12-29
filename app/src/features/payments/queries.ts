import 'server-only';
import type { OrderStatus } from '@/features/orders/status';
import { query } from '@/lib/db';

export type PaymentMethod = 'instapay' | 'vodafone_cash' | 'other_wallet';

export interface PaymentAccount {
  id: string;
  method: PaymentMethod;
  account_name: string | null;
  account_identifier: string;
  payment_url: string | null;
  instructions: string | null;
}

/** The accounts the admin has turned on for customers. */
export async function listPaymentAccounts(): Promise<PaymentAccount[]> {
  return query<PaymentAccount>(
    `SELECT id, method, account_name, account_identifier, payment_url, instructions
     FROM payment_accounts
     WHERE is_active
     ORDER BY sort_order, created_at`,
  );
}

export interface PayableOrder {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_egp: number;
  paid_egp: number;
  /** A payment is waiting for the admin. */
  in_review: boolean;
  /** Only the first payment has a deadline, set when the order is approved. */
  is_late: boolean;
}

export const PAYABLE_ORDER_COLUMNS = `
  o.id, o.order_number, o.status, o.total_egp,
  (SELECT coalesce(sum(p.amount_egp), 0) FROM payments p
   WHERE p.order_id = o.id AND p.status = 'verified') AS paid_egp,
  EXISTS (SELECT 1 FROM payments p
          WHERE p.order_id = o.id AND p.status = 'submitted') AS in_review,
  (o.status = 'awaiting_payment' AND o.payment_due_at < now()) AS is_late`;

export async function getPayableOrder(
  orderId: string,
  userId: string,
): Promise<PayableOrder | null> {
  const [order] = await query<PayableOrder>(
    `SELECT ${PAYABLE_ORDER_COLUMNS} FROM orders o WHERE o.id::text = $1 AND o.user_id = $2`,
    [orderId, userId],
  );
  return order ?? null;
}

/** Whether the order is approved and has something left to pay. */
export function canPay(order: Pick<PayableOrder, 'status' | 'total_egp' | 'paid_egp' | 'in_review'>) {
  const approved = !['pending_review', 'rejected', 'cancelled'].includes(order.status);
  return approved && !order.in_review && order.total_egp > order.paid_egp;
}
