import 'server-only';
import { query } from '@/lib/db';
import type { OrderStatus, PaymentPlan, ShipmentStatus } from '@/lib/labels';
import { likePattern } from '@/features/orders/filters';

export interface Shipment {
  id: string;
  shipment_number: string;
  name: string;
  status: ShipmentStatus;
  max_items: number;
  max_orders: number;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  estimated_arrival_date: string | null;
  actual_arrival_date: string | null;
  admin_notes: string | null;
  created_at: Date;
  orders: number;
  pieces: number;
  value_egp: number;
}

const SELECT_SHIPMENT = `
  SELECT s.id, s.shipment_number, s.name, s.status, s.max_items, s.max_orders, s.carrier,
         s.tracking_number, s.tracking_url, s.estimated_arrival_date, s.actual_arrival_date,
         s.admin_notes, s.created_at,
         content.orders, content.pieces, content.value_egp
  FROM shipments s
  CROSS JOIN LATERAL (
    SELECT count(*)::int AS orders,
           coalesce(sum(o.total_egp), 0) AS value_egp,
           coalesce(sum((
             SELECT sum(i.quantity) FROM order_items i
             WHERE i.order_id = o.id AND i.status = 'available'
           )), 0)::int AS pieces
    FROM orders o
    WHERE o.shipment_id = s.id
  ) content`;

export async function listShipments(
  search: string,
  status: ShipmentStatus | null,
): Promise<Shipment[]> {
  return query<Shipment>(
    `${SELECT_SHIPMENT}
     WHERE ($1::shipment_status IS NULL OR s.status = $1::shipment_status)
       AND ($2::text IS NULL
            OR s.name ILIKE $2 OR s.shipment_number ILIKE $2
            OR s.carrier ILIKE $2 OR s.tracking_number ILIKE $2
            OR EXISTS (
              SELECT 1 FROM orders o
              WHERE o.shipment_id = s.id
                AND (o.order_number ILIKE $2 OR o.customer_name ILIKE $2 OR o.customer_phone ILIKE $2)
            ))
     ORDER BY s.created_at DESC`,
    [status, search ? likePattern(search) : null],
  );
}

export async function getShipment(id: string): Promise<Shipment | null> {
  const [shipment] = await query<Shipment>(`${SELECT_SHIPMENT} WHERE s.id = $1`, [id]);
  return shipment ?? null;
}

export interface ShipmentOption {
  id: string;
  name: string;
  is_open: boolean;
}

export async function listShipmentOptions(): Promise<ShipmentOption[]> {
  return query<ShipmentOption>(
    `SELECT id, name, status <> 'completed' AS is_open FROM shipments ORDER BY created_at DESC`,
  );
}

export interface ShipmentOrder {
  id: string;
  order_number: string;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  shipping_governorate: string | null;
  shipping_address: string;
  customer_notes: string | null;
  source_url: string;
  total_egp: number;
  payment_plan: PaymentPlan | null;
  /** Cash the courier has to collect. */
  left_egp: number;
  pieces: number;
  items: { name: string; size: string | null; quantity: number; url: string | null }[];
}

const SELECT_SHIPMENT_ORDERS = `
  SELECT o.id, o.order_number, o.status, o.customer_name, o.customer_phone,
         o.shipping_governorate, o.shipping_address, o.customer_notes, o.source_url, o.total_egp,
         o.payment_plan,
         greatest(0, o.total_egp - (
           SELECT coalesce(sum(p.amount_egp), 0) FROM payments p
           WHERE p.order_id = o.id AND p.status = 'verified'
         )) AS left_egp,
         content.pieces, content.items
  FROM orders o
  CROSS JOIN LATERAL (
    SELECT coalesce(sum(i.quantity), 0)::int AS pieces,
           coalesce(
             json_agg(
               json_build_object(
                 'name', i.name, 'size', i.size, 'quantity', i.quantity, 'url', i.product_url
               ) ORDER BY i.position
             ),
             '[]'
           ) AS items
    FROM order_items i
    WHERE i.order_id = o.id AND i.status = 'available'
  ) content`;

export async function listShipmentOrders(shipmentId: string): Promise<ShipmentOrder[]> {
  return query<ShipmentOrder>(
    `${SELECT_SHIPMENT_ORDERS} WHERE o.shipment_id = $1 ORDER BY o.created_at`,
    [shipmentId],
  );
}

/** Paid orders that are still waiting to be put in a shipment. */
export async function listOrdersReadyToShip(): Promise<ShipmentOrder[]> {
  return query<ShipmentOrder>(
    `${SELECT_SHIPMENT_ORDERS}
     WHERE o.shipment_id IS NULL AND o.status IN ('paid', 'purchasing')
     ORDER BY o.created_at`,
  );
}
