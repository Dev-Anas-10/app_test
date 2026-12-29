import 'server-only';
import { SHOWN_STATUS } from '@/features/orders/filters';
import { query } from '@/lib/db';
import { type DateRange, resolveRange } from '@/lib/dates';
import type { OrderStatus, PaymentMethod } from '@/lib/labels';

const PAID = `('paid', 'purchasing', 'shipped', 'delivered')`;
const IN_RANGE = `
  ($1::date IS NULL OR o.created_at >= ($1::date::timestamp AT TIME ZONE 'Africa/Cairo'))
  AND ($2::date IS NULL OR o.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Africa/Cairo'))`;

interface Summary {
  orders: number;
  paid_orders: number;
  paid_total: number;
  /** Money confirmed as received, which is less when customers paid half. */
  collected: number;
  open_total: number;
  service_fees: number;
}

export async function getAnalytics(range: DateRange) {
  const { from, to } = resolveRange(range);
  const values = [from, to];

  const [[summary], [items], statuses, methods, customers] = await Promise.all([
    query<Summary>(
      `SELECT count(*)::int AS orders,
              count(*) FILTER (WHERE o.status IN ${PAID})::int AS paid_orders,
              coalesce(sum(o.total_egp) FILTER (WHERE o.status IN ${PAID}), 0) AS paid_total,
              coalesce(sum((
                SELECT sum(p.amount_egp) FROM payments p
                WHERE p.order_id = o.id AND p.status = 'verified'
              )) FILTER (WHERE o.status IN ${PAID}), 0) AS collected,
              coalesce(sum(o.total_egp) FILTER (
                WHERE o.status IN ('pending_review', 'awaiting_payment', 'payment_under_review')
              ), 0) AS open_total,
              coalesce(sum(o.service_fee_egp) FILTER (WHERE o.status IN ${PAID}), 0) AS service_fees
       FROM orders o
       WHERE ${IN_RANGE}`,
      values,
    ),
    // The margin is known only for items that have a SAR price.
    query<{ pieces: number; margin: number }>(
      `SELECT coalesce(sum(i.quantity), 0)::int AS pieces,
              coalesce(round(sum(
                i.line_total_egp - i.quantity * i.unit_price_sar * o.sar_to_egp_rate
              )), 0) AS margin
       FROM orders o
       JOIN order_items i ON i.order_id = o.id AND i.status = 'available'
       WHERE o.status IN ${PAID} AND ${IN_RANGE}`,
      values,
    ),
    query<{ status: OrderStatus; count: number }>(
      `SELECT ${SHOWN_STATUS} AS status, count(*)::int AS count
       FROM orders o
       WHERE ${IN_RANGE}
       GROUP BY 1`,
      values,
    ),
    query<{ method: PaymentMethod; count: number; total: number }>(
      `SELECT p.method, count(*)::int AS count, sum(p.amount_egp) AS total
       FROM payments p
       JOIN orders o ON o.id = p.order_id
       WHERE p.status = 'verified' AND ${IN_RANGE}
       GROUP BY p.method
       ORDER BY total DESC`,
      values,
    ),
    query<{ id: string; full_name: string; email: string; orders: number; total: number; last_order: Date }>(
      `SELECT u.id, u.full_name, u.email, count(*)::int AS orders,
              sum(o.total_egp) AS total, max(o.created_at) AS last_order
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.status IN ${PAID} AND ${IN_RANGE}
       GROUP BY u.id
       ORDER BY total DESC
       LIMIT 10`,
      values,
    ),
  ]);

  return {
    ...summary,
    pieces: items.pieces,
    profit: items.margin + summary.service_fees,
    statuses: Object.fromEntries(statuses.map((row) => [row.status, row.count])) as Partial<
      Record<OrderStatus, number>
    >,
    methods,
    customers,
  };
}

export interface RegisteredUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  created_at: Date;
  last_login_at: Date | null;
}

/** The customers who signed in most recently. */
export async function listRecentCustomers(): Promise<RegisteredUser[]> {
  return query<RegisteredUser>(
    `SELECT id, full_name, email, phone, created_at, last_login_at
     FROM users
     WHERE role = 'customer'
     ORDER BY last_login_at DESC NULLS LAST, created_at DESC
     LIMIT 50`,
  );
}
