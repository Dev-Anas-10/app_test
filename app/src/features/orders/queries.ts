import 'server-only';
import { query } from '@/lib/db';
import type { PaymentPlan } from '@/features/payments/amounts';
import type { PaymentMethod } from '@/features/payments/queries';
import type { OrderStatus, SHIPMENT_STATUS } from './status';

export interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  total_egp: number;
  created_at: Date;
  products: number;
  images: string[] | null;
}

export async function listOrders(userId: string): Promise<OrderRow[]> {
  return query<OrderRow>(
    `SELECT o.id, o.order_number, o.status, o.total_egp, o.created_at,
            content.products, content.images
     FROM orders o
     CROSS JOIN LATERAL (
       SELECT count(*)::int AS products,
              (array_agg(i.image_url ORDER BY i.position)
                 FILTER (WHERE i.image_url IS NOT NULL))[1:3] AS images
       FROM order_items i
       WHERE i.order_id = o.id
     ) content
     WHERE o.user_id = $1
     ORDER BY o.created_at DESC`,
    [userId],
  );
}

export interface OrderDetail {
  id: string;
  order_number: string;
  status: OrderStatus;
  created_at: Date;
  items_subtotal_egp: number;
  service_fee_percent: number;
  service_fee_egp: number;
  shipping_fee_egp: number;
  total_egp: number;
  payment_plan: PaymentPlan | null;
  admin_comment: string | null;
  rejection_reason: string | null;
  cancellation_reason: string | null;
  delivery_carrier: string | null;
  delivery_tracking_number: string | null;
  delivery_tracking_url: string | null;
  delivery_note: string | null;
  estimated_delivery: string | null;
  shipment_status: keyof typeof SHIPMENT_STATUS | null;
}

export interface OrderPayment {
  id: string;
  method: PaymentMethod;
  status: 'submitted' | 'verified' | 'rejected';
  amount_egp: number;
  transaction_reference: string | null;
  admin_note: string | null;
  submitted_at: Date;
}

export interface OrderItem {
  id: string;
  status: 'available' | 'out_of_stock' | 'rejected';
  name: string;
  image_url: string | null;
  product_url: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  unit_price_egp: number | null;
  line_total_egp: number | null;
  admin_comment: string | null;
}

export interface TrackingUpdate {
  id: string;
  message: string;
  created_at: Date;
}

/** One order with everything the customer sees, or null if it is not theirs. */
export async function getOrder(orderId: string, userId: string) {
  const [order] = await query<OrderDetail>(
    `SELECT o.id, o.order_number, o.status, o.created_at, o.items_subtotal_egp,
            o.service_fee_percent, o.service_fee_egp, o.shipping_fee_egp, o.total_egp,
            o.payment_plan, o.admin_comment, o.rejection_reason, o.cancellation_reason,
            o.delivery_carrier, o.delivery_tracking_number, o.delivery_tracking_url,
            o.delivery_note, o.estimated_delivery_date::text AS estimated_delivery,
            s.status AS shipment_status
     FROM orders o
     LEFT JOIN shipments s ON s.id = o.shipment_id
     WHERE o.id::text = $1 AND o.user_id = $2`,
    [orderId, userId],
  );
  if (!order) return null;

  const [items, payments, tracking] = await Promise.all([
    query<OrderItem>(
      `SELECT id, status, name, image_url, product_url, color, size, quantity,
              unit_price_egp, line_total_egp, admin_comment
       FROM order_items
       WHERE order_id = $1
       ORDER BY position`,
      [order.id],
    ),
    query<OrderPayment>(
      `SELECT id, method, status, amount_egp, transaction_reference, admin_note, submitted_at
       FROM payments
       WHERE order_id = $1
       ORDER BY submitted_at`,
      [order.id],
    ),
    query<TrackingUpdate>(
      `SELECT id, message, created_at
       FROM order_tracking_updates
       WHERE order_id = $1
       ORDER BY created_at DESC, id DESC`,
      [order.id],
    ),
  ]);
  return { order, items, payments, tracking };
}
