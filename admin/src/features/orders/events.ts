import 'server-only';
import type { PoolClient } from 'pg';
import type { OrderEventType, OrderStatus } from '@/lib/labels';

interface NewOrderEvent {
  orderId: string;
  adminId: string;
  type: OrderEventType;
  from?: OrderStatus;
  to?: OrderStatus;
  note?: string | null;
  details?: { old_total: number; new_total: number } | { shipment: string };
}

/** Records something an admin did to an order. */
export async function recordOrderEvent(client: PoolClient, event: NewOrderEvent): Promise<void> {
  await client.query(
    `INSERT INTO order_events
       (order_id, event_type, from_status, to_status, actor_type, actor_user_id, note, details)
     VALUES ($1, $2, $3, $4, 'admin', $5, $6, $7)`,
    [
      event.orderId,
      event.type,
      event.from ?? null,
      event.to ?? null,
      event.adminId,
      event.note ?? null,
      JSON.stringify(event.details ?? {}),
    ],
  );
}
