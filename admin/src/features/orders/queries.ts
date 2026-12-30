import 'server-only';
import { cache } from 'react';
import { query } from '@/lib/db';
import type {
  ActorType,
  ItemStatus,
  OrderEventType,
  OrderStatus,
  PaymentMethod,
  PaymentPlan,
  PaymentStatus,
} from '@/lib/labels';
import {
  HAS_PAYMENT_TO_REVIEW,
  type OrderFilters,
  SHOWN_STATUS,
  buildOrderWhere,
} from './filters';

export const PAGE_SIZE = 10;

const ORDER_JOINS = `
  FROM orders o
  JOIN users u ON u.id = o.user_id
  LEFT JOIN shipments s ON s.id = o.shipment_id`;

/** What has been confirmed as received for an order `o`. */
const PAID_EGP = `(
  SELECT coalesce(sum(p.amount_egp), 0) FROM payments p
  WHERE p.order_id = o.id AND p.status = 'verified'
)`;

export interface OrderRow {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string | null;
  total_egp: number;
  paid_egp: number;
  payment_plan: PaymentPlan | null;
  created_at: Date;
  shipment_id: string | null;
  shipment_name: string | null;
  pieces: number;
  images: string[] | null;
}

export async function listOrders(
  filters: OrderFilters,
): Promise<{ orders: OrderRow[]; total: number }> {
  const { where, values } = buildOrderWhere(filters);
  const offset = (filters.page - 1) * PAGE_SIZE;

  const [orders, [count]] = await Promise.all([
    query<OrderRow>(
      `SELECT o.id, o.order_number, ${SHOWN_STATUS} AS status, o.customer_name, o.customer_phone,
              o.total_egp, o.payment_plan, o.created_at, o.shipment_id, s.name AS shipment_name,
              items.pieces, items.images, ${PAID_EGP} AS paid_egp
       ${ORDER_JOINS}
       CROSS JOIN LATERAL (
         SELECT coalesce(sum(i.quantity) FILTER (WHERE i.status = 'available'), 0)::int AS pieces,
                (array_agg(i.image_url ORDER BY i.position)
                   FILTER (WHERE i.image_url IS NOT NULL))[1:3] AS images
         FROM order_items i
         WHERE i.order_id = o.id
       ) items
       ${where}
       ORDER BY o.created_at DESC, o.id
       LIMIT ${PAGE_SIZE} OFFSET ${offset}`,
      values,
    ),
    query<{ total: number }>(`SELECT count(*)::int AS total ${ORDER_JOINS} ${where}`, values),
  ]);
  return { orders, total: count.total };
}

/** The order below this one in the list with these filters, or null if it is the last. */
export async function getNextOrderId(id: string, filters: OrderFilters): Promise<string | null> {
  const { where, values } = buildOrderWhere(filters);
  const [next] = await query<{ id: string }>(
    `SELECT o.id
     ${ORDER_JOINS}
     JOIN orders shown ON shown.id = $${values.length + 1}
     ${where ? `${where} AND` : 'WHERE'}
       (o.created_at < shown.created_at OR (o.created_at = shown.created_at AND o.id > shown.id))
     ORDER BY o.created_at DESC, o.id
     LIMIT 1`,
    [...values, id],
  );
  return next?.id ?? null;
}

/** How many orders are in each status, read once per request. */
export const countOrdersByStatus = cache(async (): Promise<Partial<Record<OrderStatus, number>>> => {
  const rows = await query<{ status: OrderStatus; count: number }>(
    `SELECT ${SHOWN_STATUS} AS status, count(*)::int AS count FROM orders o GROUP BY 1`,
  );
  return Object.fromEntries(rows.map((row) => [row.status, row.count]));
});

/** How many orders have a payment to check, whatever their status is. */
export const countPaymentsToReview = cache(async (): Promise<number> => {
  const [row] = await query<{ count: number }>(
    `SELECT count(*)::int AS count FROM orders o WHERE ${HAS_PAYMENT_TO_REVIEW}`,
  );
  return row.count;
});

export interface OrderExportRow {
  order_number: string;
  created_at: Date;
  customer_name: string;
  customer_phone: string | null;
  email: string;
  shipping_governorate: string | null;
  shipping_address: string | null;
  customer_notes: string | null;
  status: OrderStatus;
  shipment_name: string | null;
  pieces: number;
  items: string | null;
  items_subtotal_egp: number;
  service_fee_egp: number;
  shipping_fee_egp: number;
  payment_fee_egp: number;
  total_egp: number;
  payment_plan: PaymentPlan | null;
  paid_egp: number;
  payment_methods: PaymentMethod[] | null;
  transaction_references: string | null;
  source_url: string;
}

/** Orders for a CSV file: the chosen ones, or everything that matches the filters. */
export async function listOrdersForExport(
  filters: OrderFilters,
  ids: string[],
): Promise<OrderExportRow[]> {
  const { where, values } = ids.length
    ? { where: 'WHERE o.id = ANY($1::uuid[])', values: [ids] }
    : buildOrderWhere(filters);

  return query<OrderExportRow>(
    `SELECT o.order_number, o.created_at, o.customer_name, o.customer_phone, u.email,
            o.shipping_governorate, o.shipping_address, o.customer_notes, ${SHOWN_STATUS} AS status,
            s.name AS shipment_name, items.pieces, items.items,
            o.items_subtotal_egp, o.service_fee_egp, o.shipping_fee_egp, o.payment_fee_egp, o.total_egp,
            o.payment_plan, ${PAID_EGP} AS paid_egp, payment.payment_methods, payment.transaction_references,
            o.source_url
     ${ORDER_JOINS}
     CROSS JOIN LATERAL (
       SELECT coalesce(sum(i.quantity), 0)::int AS pieces,
              string_agg(
                concat_ws(' | ', i.name, i.size, i.color, i.shein_sku) || ' ×' || i.quantity,
                ' ; ' ORDER BY i.position
              ) AS items
       FROM order_items i
       WHERE i.order_id = o.id AND i.status = 'available'
     ) items
     CROSS JOIN LATERAL (
       SELECT array_agg(DISTINCT p.method::text) AS payment_methods,
              string_agg(coalesce(p.transaction_reference, p.sender_identifier), ' ; '
                         ORDER BY p.submitted_at) AS transaction_references
       FROM payments p
       WHERE p.order_id = o.id AND p.status IN ('submitted', 'verified')
     ) payment
     ${where}
     ORDER BY o.created_at DESC, o.id`,
    values,
  );
}

export interface OrderDetail {
  id: string;
  order_number: string;
  status: OrderStatus;
  /** Changes with every update, so an outdated screen cannot overwrite newer data. */
  version: string;
  email: string;
  customer_name: string;
  customer_phone: string | null;
  shipping_governorate: string | null;
  shipping_address: string | null;
  customer_notes: string | null;
  /** The link the customer pasted, usually a onelink that opens the SHEIN app. */
  source_input: string;
  source_url: string;
  sar_to_egp_rate: number;
  profit_margin_percent: number;
  service_fee_percent: number;
  shipping_fee_egp: number;
  payment_fee_egp: number;
  total_egp: number;
  payment_plan: PaymentPlan | null;
  payment_due_at: Date | null;
  admin_comment: string | null;
  rejection_reason: string | null;
  reviewed_at: Date | null;
  reviewer_name: string | null;
  cancelled_by: ActorType | null;
  cancelled_at: Date | null;
  cancellation_reason: string | null;
  delivery_carrier: string | null;
  delivery_tracking_number: string | null;
  delivery_tracking_url: string | null;
  delivery_note: string | null;
  estimated_delivery_date: string | null;
  shipment_id: string | null;
  shipment_name: string | null;
  created_at: Date;
}

export interface OrderItem {
  id: string;
  status: ItemStatus;
  shein_sku: string | null;
  name: string;
  image_url: string | null;
  product_url: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  unit_price_sar: number | null;
  unit_price_egp: number | null;
  original_unit_price_egp: number | null;
  admin_comment: string | null;
}

export interface Payment {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount_egp: number;
  sender_identifier: string | null;
  transaction_reference: string | null;
  receipt_url: string | null;
  admin_note: string | null;
  submitted_at: Date;
}

export interface OrderEvent {
  id: string;
  event_type: OrderEventType;
  from_status: OrderStatus | null;
  to_status: OrderStatus | null;
  actor_type: ActorType;
  actor_name: string | null;
  note: string | null;
  details: { old_total?: number; new_total?: number; shipment?: string };
  created_at: Date;
}

export interface TrackingUpdate {
  id: string;
  message: string;
  created_at: Date;
}

export async function getOrder(id: string) {
  const [[order], items, payments, tracking, events] = await Promise.all([
    query<OrderDetail>(
      `SELECT o.id, o.order_number, ${SHOWN_STATUS} AS status, o.updated_at::text AS version, u.email,
              o.customer_name, o.customer_phone, o.shipping_governorate, o.shipping_address,
              o.customer_notes, o.source_input, o.source_url, o.sar_to_egp_rate, o.profit_margin_percent,
              o.service_fee_percent, o.shipping_fee_egp, o.payment_fee_egp, o.total_egp, o.payment_plan, o.payment_due_at,
              o.admin_comment, o.rejection_reason, o.reviewed_at,
              reviewer.full_name AS reviewer_name,
              o.cancelled_by, o.cancelled_at, o.cancellation_reason,
              o.delivery_carrier, o.delivery_tracking_number, o.delivery_tracking_url,
              o.delivery_note, o.estimated_delivery_date,
              o.shipment_id, s.name AS shipment_name, o.created_at
       ${ORDER_JOINS}
       LEFT JOIN users reviewer ON reviewer.id = o.reviewed_by
       WHERE o.id = $1`,
      [id],
    ),
    query<OrderItem>(
      `SELECT id, status, shein_sku, name, image_url, product_url, color, size, quantity,
              unit_price_sar, unit_price_egp, original_unit_price_egp, admin_comment
       FROM order_items
       WHERE order_id = $1
       ORDER BY position`,
      [id],
    ),
    query<Payment>(
      `SELECT id, method, status, amount_egp, sender_identifier, transaction_reference,
              receipt_url, admin_note, submitted_at
       FROM payments
       WHERE order_id = $1
       ORDER BY submitted_at DESC`,
      [id],
    ),
    query<TrackingUpdate>(
      `SELECT id, message, created_at
       FROM order_tracking_updates
       WHERE order_id = $1
       ORDER BY created_at DESC, id DESC`,
      [id],
    ),
    query<OrderEvent>(
      `SELECT e.id, e.event_type, e.from_status, e.to_status, e.actor_type,
              actor.full_name AS actor_name, e.note, e.details, e.created_at
       FROM order_events e
       LEFT JOIN users actor ON actor.id = e.actor_user_id
       WHERE e.order_id = $1
       ORDER BY e.created_at DESC, e.id DESC`,
      [id],
    ),
  ]);
  return order ? { order, items, payments, tracking, events } : null;
}
