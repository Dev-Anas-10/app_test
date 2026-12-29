import 'server-only';
import type { OrderStatus } from '@/features/orders/status';
import { query } from '@/lib/db';

export type PaymentMethod = 'instapay' | 'vodafone_cash' | 'other_wallet' | 'cash_on_delivery';

export interface PaymentAccount {
  id: string;
  method: Exclude<PaymentMethod, 'cash_on_delivery'>;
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
  /** The time to pay, set when the order was approved, has passed. */
  is_late: boolean;
}

export const PAYABLE_ORDER_COLUMNS = `
  o.id, o.order_number, o.status, o.total_egp,
  coalesce(o.payment_due_at < now(), false) AS is_late`;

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
