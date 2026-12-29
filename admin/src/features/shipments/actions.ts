'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { PoolClient } from 'pg';
import { recordOrderEvent } from '@/features/orders/events';
import { type ActionState, UserError, runAction } from '@/lib/action';
import { requireAdmin } from '@/lib/auth';
import { query, transaction } from '@/lib/db';
import {
  isUuid,
  optionalDate,
  optionalText,
  optionalUrl,
  requiredNumber,
  requiredText,
  uuidList,
} from '@/lib/form';
import {
  type OrderStatus,
  SHIPMENT_STATUS,
  type ShipmentStatus,
  isKeyOf,
  isPaid,
} from '@/lib/labels';

interface LockedShipment {
  name: string;
  status: ShipmentStatus;
  max_items: number;
  max_orders: number;
}

async function lockShipment(client: PoolClient, id: string): Promise<LockedShipment> {
  const { rows } = isUuid(id)
    ? await client.query<LockedShipment>(
        'SELECT name, status, max_items, max_orders FROM shipments WHERE id = $1 FOR UPDATE',
        [id],
      )
    : { rows: [] };
  if (!rows[0]) throw new UserError('الشحنة غير موجودة.');
  return rows[0];
}

async function checkCapacity(
  client: PoolClient,
  shipmentId: string,
  limits: { max_items: number; max_orders: number },
): Promise<void> {
  const { rows } = await client.query<{ orders: number; pieces: number }>(
    `SELECT count(DISTINCT o.id)::int AS orders, coalesce(sum(i.quantity), 0)::int AS pieces
     FROM orders o
     LEFT JOIN order_items i ON i.order_id = o.id AND i.status = 'available'
     WHERE o.shipment_id = $1`,
    [shipmentId],
  );
  const { orders, pieces } = rows[0];
  if (orders > limits.max_orders || pieces > limits.max_items) {
    throw new UserError(
      `سعة الشحنة مش كفاية: هيكون فيها ${orders} طلب من ${limits.max_orders}، و${pieces} قطعة من ${limits.max_items}.`,
    );
  }
}

/** Moves the chosen orders into a shipment, or out of any shipment ('none'). */
export async function assignOrders(_state: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const ids = uuidList(form, 'ids');
      const target = form.get('targetShipment');
      if (!ids.length) throw new UserError('اختار طلب واحد على الأقل.');
      if (typeof target !== 'string' || !target) throw new UserError('اختار الشحنة.');

      const shipment = target === 'none' ? null : await lockShipment(client, target);
      if (shipment?.status === 'completed') {
        throw new UserError('الشحنة مكتملة ولا يمكن إضافة طلبات لها.');
      }

      const { rows: orders } = await client.query<{
        id: string;
        order_number: string;
        status: OrderStatus;
        shipment_id: string | null;
      }>(
        `SELECT id, order_number, status, shipment_id
         FROM orders
         WHERE id = ANY($1::uuid[])
         ORDER BY id
         FOR UPDATE`,
        [ids],
      );
      const unpaid = orders.filter((order) => !isPaid(order.status));
      if (shipment && unpaid.length) {
        const numbers = unpaid.map((order) => order.order_number).join('، ');
        throw new UserError(`الشحنات للطلبات المدفوعة فقط. طلبات غير مدفوعة: ${numbers}`);
      }

      const shipmentId = shipment ? target : null;
      const moving = orders.filter((order) => order.shipment_id !== shipmentId);
      if (!moving.length) return 'مفيش تغيير: الطلبات في مكانها بالفعل.';

      await client.query('UPDATE orders SET shipment_id = $2 WHERE id = ANY($1::uuid[])', [
        moving.map((order) => order.id),
        shipmentId,
      ]);
      if (shipment) await checkCapacity(client, target, shipment);

      const { rows: previous } = await client.query<{ id: string; name: string }>(
        'SELECT id, name FROM shipments WHERE id = ANY($1::uuid[])',
        [moving.map((order) => order.shipment_id).filter(Boolean)],
      );
      for (const order of moving) {
        const oldName = previous.find((item) => item.id === order.shipment_id)?.name ?? '';
        await recordOrderEvent(client, {
          orderId: order.id,
          adminId: admin.id,
          type: shipment ? 'shipment_assigned' : 'shipment_removed',
          details: { shipment: shipment ? shipment.name : oldName },
        });
      }
      return shipment
        ? `تمت إضافة ${moving.length} طلب إلى «${shipment.name}».`
        : `تمت إزالة ${moving.length} طلب من الشحنات.`;
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

function readShipment(form: FormData) {
  return {
    name: requiredText(form, 'name', 'اسم الشحنة'),
    max_items: requiredNumber(form, 'maxItems', 'أقصى عدد قطع', { min: 1, max: 100_000, integer: true }),
    max_orders: requiredNumber(form, 'maxOrders', 'أقصى عدد طلبات', { min: 1, max: 10_000, integer: true }),
    carrier: optionalText(form, 'carrier'),
    trackingNumber: optionalText(form, 'trackingNumber'),
    trackingUrl: optionalUrl(form, 'trackingUrl', 'رابط التتبع'),
    estimatedArrival: optionalDate(form, 'estimatedArrival', 'تاريخ الوصول المتوقع'),
    notes: optionalText(form, 'notes'),
    actualArrival: optionalDate(form, 'actualArrival', 'تاريخ الوصول الفعلي'),
  };
}

/** Creates a shipment with its name and expected date. The rest is filled in on its page. */
export async function createShipment(_state: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();

  let id = '';
  const result = await runAction(async () => {
    const [created] = await query<{ id: string }>(
      `INSERT INTO shipments (name, estimated_arrival_date)
       VALUES ($1, $2)
       RETURNING id`,
      [
        requiredText(form, 'name', 'اسم الشحنة'),
        optionalDate(form, 'estimatedArrival', 'تاريخ الوصول المتوقع'),
      ],
    );
    id = created.id;
    return '';
  });
  if (!result?.ok) return result;

  revalidatePath('/', 'layout');
  redirect(`/shipments/${id}`);
}

export async function updateShipment(
  shipmentId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const status = form.get('status');
      if (!isKeyOf(SHIPMENT_STATUS, status)) throw new UserError('اختار حالة صحيحة.');

      const shipment = readShipment(form);
      await lockShipment(client, shipmentId);
      await checkCapacity(client, shipmentId, shipment);
      await client.query(
        `UPDATE shipments
         SET name = $3, max_items = $4, max_orders = $5, carrier = $6, tracking_number = $7,
             tracking_url = $8, estimated_arrival_date = $9, admin_notes = $10,
             actual_arrival_date = $11, status = $2
         WHERE id = $1`,
        [shipmentId, status, ...Object.values(shipment)],
      );
      return 'تم حفظ بيانات الشحنة.';
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

/** Deletes a shipment. Its orders stay, and go back to waiting for a shipment. */
export async function deleteShipment(shipmentId: string): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const shipment = await lockShipment(client, shipmentId);
      const { rows: orders } = await client.query<{ id: string }>(
        'UPDATE orders SET shipment_id = NULL WHERE shipment_id = $1 RETURNING id',
        [shipmentId],
      );
      for (const order of orders) {
        await recordOrderEvent(client, {
          orderId: order.id,
          adminId: admin.id,
          type: 'shipment_removed',
          details: { shipment: shipment.name },
        });
      }
      await client.query('DELETE FROM shipments WHERE id = $1', [shipmentId]);
      return '';
    }),
  );
  if (!result?.ok) return result;

  revalidatePath('/', 'layout');
  redirect('/shipments');
}
