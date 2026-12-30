'use server';

import { revalidatePath } from 'next/cache';
import type { PoolClient } from 'pg';
import { type ActionState, UserError, runAction } from '@/lib/action';
import { requireAdmin } from '@/lib/auth';
import { query, transaction } from '@/lib/db';
import {
  isUuid,
  optionalDate,
  optionalNumber,
  optionalText,
  optionalUrl,
  requiredNumber,
} from '@/lib/form';
import { ITEM_STATUS, type OrderStatus, isKeyOf, isPaid } from '@/lib/labels';
import { recordOrderEvent } from './events';
import { MAX_REJECTED_PAYMENTS } from './payment-limit';
import { calculateTotals } from './totals';

interface LockedOrder {
  status: OrderStatus;
  version: string;
  service_fee_percent: number;
  shipping_fee_egp: number;
  payment_fee_egp: number;
  total_egp: number;
}

/** Reads the order and keeps others from changing it until the transaction ends. */
async function lockOrder(client: PoolClient, orderId: string): Promise<LockedOrder> {
  const { rows } = isUuid(orderId)
    ? await client.query<LockedOrder>(
        `SELECT status, updated_at::text AS version, service_fee_percent, shipping_fee_egp,
                payment_fee_egp, total_egp
         FROM orders
         WHERE id = $1
         FOR UPDATE`,
        [orderId],
      )
    : { rows: [] };
  if (!rows[0]) throw new UserError('الطلب غير موجود.');
  return rows[0];
}

const NOT_APPROVED: OrderStatus[] = ['pending_review', 'rejected', 'cancelled'];
const CAN_REJECT: OrderStatus[] = ['pending_review', 'awaiting_payment'];
/** Shown to the customer. */
const PAYMENTS_REJECTED_REASON =
  'الطلب اتقفل لأن الدفع ما اتأكدش أكتر من مرة. لو كنتي حوّلتي فعلًا، كلّمينا من زرار الدعم ومعاكي صورة التحويل.';

/** Saves the item review and, depending on the button, approves or rejects the order. */
export async function reviewOrder(
  orderId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const intent = form.get('intent');
      const order = await lockOrder(client, orderId);

      if (order.version !== form.get('version')) {
        throw new UserError('الطلب اتغيّر بعد ما فتحته ولم يتم الحفظ. راجع البيانات الجديدة وعدّل تاني.');
      }
      if (order.status === 'delivered') throw new UserError('لا يمكن تعديل طلب تم توصيله.');
      if (intent === 'approve' && !NOT_APPROVED.includes(order.status)) {
        throw new UserError('الطلب معتمد بالفعل.');
      }
      if (intent === 'reject' && !CAN_REJECT.includes(order.status)) {
        throw new UserError('لا يمكن رفض الطلب في حالته الحالية.');
      }

      const { rows: ids } = await client.query<{ id: string }>(
        'SELECT id FROM order_items WHERE order_id = $1 ORDER BY position',
        [orderId],
      );
      const items = ids.map(({ id }, index) => {
        const status = form.get(`status:${id}`);
        if (!isKeyOf(ITEM_STATUS, status)) throw new UserError('بيانات المنتجات غير مكتملة.');
        const label = `المنتج ${index + 1}`;
        return {
          id,
          status,
          quantity: requiredNumber(form, `quantity:${id}`, `كمية ${label}`, {
            min: 1,
            max: 1000,
            integer: true,
          }),
          unitPrice: optionalNumber(form, `price:${id}`, `سعر ${label}`, { min: 0.01, max: 1_000_000 }),
          comment: optionalText(form, `comment:${id}`),
        };
      });

      const staysOrBecomesApproved = intent === 'approve' || !NOT_APPROVED.includes(order.status);
      if (staysOrBecomesApproved && intent !== 'reject') {
        const available = items.filter((item) => item.status === 'available');
        if (!available.length) throw new UserError('لازم يكون في الطلب منتج واحد متاح على الأقل.');
        if (available.some((item) => item.unitPrice === null)) {
          throw new UserError('حدد سعر كل المنتجات المتاحة الأول.');
        }
      }

      const totals = calculateTotals(
        items,
        order.service_fee_percent,
        order.shipping_fee_egp,
        order.payment_fee_egp,
      );
      const totalChanged = totals.total !== order.total_egp;
      if (
        totalChanged &&
        !NOT_APPROVED.includes(order.status) &&
        intent !== 'reject' &&
        form.get('confirmPriceChange') !== 'on'
      ) {
        throw new UserError('الطلب معتمد. علّم على خانة تأكيد تغيير المبلغ عشان تحفظ السعر الجديد.');
      }

      for (const item of items) {
        await client.query(
          `UPDATE order_items
           SET status = $2,
               quantity = $3,
               unit_price_egp = $4::numeric,
               original_unit_price_egp =
                 CASE WHEN original_unit_price_egp > $4::numeric THEN original_unit_price_egp END,
               admin_comment = $5
           WHERE id = $1`,
          [item.id, item.status, item.quantity, item.unitPrice, item.comment],
        );
      }

      const adminComment = optionalText(form, 'adminComment');
      const rejectionReason = optionalText(form, 'rejectionReason');
      await client.query(
        `UPDATE orders
         SET items_subtotal_egp = $2, service_fee_egp = $3, admin_comment = $4
         WHERE id = $1`,
        [orderId, totals.subtotal, totals.serviceFee, adminComment],
      );
      if (totalChanged) {
        await recordOrderEvent(client, {
          orderId,
          adminId: admin.id,
          type: 'price_updated',
          details: { old_total: order.total_egp, new_total: totals.total },
        });
      }

      if (intent === 'approve') {
        await client.query(
          `UPDATE orders
           SET status = 'awaiting_payment',
               price_locked_at = now(),
               payment_due_at = now() + make_interval(mins => settings.payment_window_minutes),
               reviewed_by = $2,
               reviewed_at = now(),
               rejection_reason = NULL,
               cancelled_by = NULL,
               cancelled_at = NULL,
               cancellation_reason = NULL
           FROM store_settings settings
           WHERE orders.id = $1`,
          [orderId, admin.id],
        );
      } else if (intent === 'reject') {
        await client.query(
          `UPDATE orders
           SET status = 'rejected',
               rejection_reason = $3,
               payment_due_at = NULL,
               reviewed_by = $2,
               reviewed_at = now()
           WHERE id = $1`,
          [orderId, admin.id, rejectionReason],
        );
      }

      if (intent === 'approve' || intent === 'reject') {
        await recordOrderEvent(client, {
          orderId,
          adminId: admin.id,
          type: 'status_changed',
          from: order.status,
          to: intent === 'approve' ? 'awaiting_payment' : 'rejected',
          note: intent === 'approve' ? adminComment : rejectionReason,
        });
      }

      if (intent === 'approve') return 'تم اعتماد الطلب، والعميل يقدر يدفع دلوقتي.';
      if (intent === 'reject') return 'تم رفض الطلب.';
      return 'تم حفظ التعديلات.';
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

/**
 * Confirms or rejects the payment that is waiting for review. The first payment
 * moves the order on. A later one, for the rest of the amount, does not.
 * Rejecting the first payment too many times closes the order, to stop fake ones.
 */
export async function reviewPayment(
  orderId: string,
  paymentId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const verified = form.get('intent') === 'verify';
      const order = await lockOrder(client, orderId);
      const isFirstPayment = order.status === 'payment_under_review';
      if (!isFirstPayment && !isPaid(order.status)) {
        throw new UserError('الدفع ده مش بانتظار المراجعة. حدّث الصفحة.');
      }

      let closesOrder = false;
      if (isFirstPayment && !verified) {
        const { rows } = await client.query<{ rejected: number }>(
          `SELECT count(*)::int AS rejected FROM payments WHERE order_id = $1 AND status = 'rejected'`,
          [orderId],
        );
        closesOrder = rows[0].rejected + 1 >= MAX_REJECTED_PAYMENTS;
      }

      const defaultNote = closesOrder
        ? 'بيانات التحويل غير مطابقة أو لم تصل.'
        : 'بيانات التحويل غير مطابقة أو لم تصل. راجع البيانات وأرسلها مرة أخرى.';
      const note = optionalText(form, 'note') ?? (verified ? null : defaultNote);
      const { rowCount } = await client.query(
        `UPDATE payments
         SET status = $3, admin_note = $4, reviewed_by = $5, reviewed_at = now()
         WHERE id = $1 AND order_id = $2 AND status = 'submitted'`,
        [paymentId, orderId, verified ? 'verified' : 'rejected', note, admin.id],
      );
      if (!rowCount) throw new UserError('الدفع ده اتراجع بالفعل. حدّث الصفحة.');

      if (isFirstPayment && verified) {
        await client.query(
          `UPDATE orders SET status = 'paid', payment_due_at = NULL WHERE id = $1`,
          [orderId],
        );
        await addTracking(client, orderId, admin.id, 'تم تأكيد الدفع، وطلبك دخل التنفيذ.');
      } else if (closesOrder) {
        await client.query(
          `UPDATE orders
           SET status = 'rejected',
               rejection_reason = $3,
               payment_plan = NULL,
               payment_fee_egp = 0,
               payment_due_at = NULL,
               reviewed_by = $2,
               reviewed_at = now()
           WHERE id = $1`,
          [orderId, admin.id, PAYMENTS_REJECTED_REASON],
        );
      } else if (isFirstPayment) {
        // The customer gets a full new payment window to try again.
        await client.query(
          `UPDATE orders
           SET status = 'awaiting_payment',
               payment_plan = NULL,
               payment_fee_egp = 0,
               payment_due_at = now() + make_interval(mins => settings.payment_window_minutes)
           FROM store_settings settings
           WHERE orders.id = $1`,
          [orderId],
        );
      }

      await recordOrderEvent(client, {
        orderId,
        adminId: admin.id,
        type: verified ? 'payment_verified' : 'payment_rejected',
        from: order.status,
        to: !isFirstPayment
          ? order.status
          : verified
            ? 'paid'
            : closesOrder
              ? 'rejected'
              : 'awaiting_payment',
        note,
      });
      if (verified) return 'تم تأكيد الدفع.';
      return closesOrder
        ? 'تم رفض الدفع وقفل الطلب، لأن دي مش أول دفعة تترفض.'
        : 'تم رفض الدفع، والعميل يقدر يحاول مرة واحدة كمان.';
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

function trackingMessage(form: FormData): string | null {
  const message = optionalText(form, 'message');
  if (message && message.length > 300) {
    throw new UserError('التحديث طويل. خليه أقل من 300 حرف.');
  }
  return message;
}

async function addTracking(
  client: PoolClient,
  orderId: string,
  adminId: string,
  message: string,
): Promise<void> {
  await client.query(
    'INSERT INTO order_tracking_updates (order_id, message, created_by) VALUES ($1, $2, $3)',
    [orderId, message, adminId],
  );
}

export async function deleteTrackingUpdate(
  orderId: string,
  updateId: string,
): Promise<ActionState> {
  await requireAdmin();

  const result = await runAction(async () => {
    await query('DELETE FROM order_tracking_updates WHERE id = $1 AND order_id = $2', [
      updateId,
      orderId,
    ]);
    return 'تم حذف التحديث.';
  });

  revalidatePath(`/orders/${orderId}`);
  return result;
}

/** Records the cash the courier collected for the rest of a deposit order. */
export async function collectRest(orderId: string): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const order = await lockOrder(client, orderId);
      if (!isPaid(order.status)) throw new UserError('لازم الدفعة الأولى تتأكد الأول.');

      const { rows } = await client.query<{ paid: number }>(
        `SELECT coalesce(sum(amount_egp), 0) AS paid
         FROM payments
         WHERE order_id = $1 AND status = 'verified'`,
        [orderId],
      );
      const left = Math.round((order.total_egp - rows[0].paid) * 100) / 100;
      if (left <= 0) throw new UserError('الطلب مدفوع بالكامل بالفعل.');

      await client.query(
        `INSERT INTO payments (order_id, method, status, amount_egp, reviewed_by, reviewed_at)
         VALUES ($1, 'cash_on_delivery', 'verified', $2, $3, now())`,
        [orderId, left, admin.id],
      );
      await recordOrderEvent(client, {
        orderId,
        adminId: admin.id,
        type: 'payment_verified',
        from: order.status,
        to: order.status,
        note: `تحصيل ${left} ج.م كاش عند الاستلام`,
      });
      return 'تم تسجيل تحصيل الباقي.';
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

/** Updates the stage and delivery details of a paid order, and adds a message if there is one. */
export async function updateTracking(
  orderId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const status = form.get('status') as OrderStatus;
      if (!isPaid(status)) throw new UserError('اختار مرحلة صحيحة.');

      const message = trackingMessage(form);

      const order = await lockOrder(client, orderId);
      if (!isPaid(order.status)) throw new UserError('لازم الدفع يتأكد الأول.');
      if (order.version !== form.get('version')) {
        throw new UserError('الطلب اتغيّر بعد ما فتحته ولم يتم الحفظ. حدّث الصفحة وحاول تاني.');
      }

      const note = optionalText(form, 'note');
      await client.query(
        `UPDATE orders
         SET status = $2,
             delivery_carrier = $3,
             delivery_tracking_number = $4,
             delivery_tracking_url = $5,
             estimated_delivery_date = $6,
             delivery_note = $7
         WHERE id = $1`,
        [
          orderId,
          status,
          optionalText(form, 'carrier'),
          optionalText(form, 'trackingNumber'),
          optionalUrl(form, 'trackingUrl', 'رابط التتبع'),
          optionalDate(form, 'estimatedDate', 'تاريخ التوصيل المتوقع'),
          note,
        ],
      );
      if (message) await addTracking(client, orderId, admin.id, message);
      if (status !== order.status) {
        await recordOrderEvent(client, {
          orderId,
          adminId: admin.id,
          type: 'status_changed',
          from: order.status,
          to: status,
          note,
        });
      }
      return 'تم الحفظ، والعميل شايف التحديث.';
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

/** Sets the stage of every order in a shipment, sends them all a message, or both. */
export async function updateShipmentTracking(
  shipmentId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      // Empty leaves each order at its own stage.
      const status = (form.get('status') || null) as OrderStatus | null;
      if (status && !isPaid(status)) throw new UserError('اختار مرحلة صحيحة.');
      const message = trackingMessage(form);
      if (!status && !message) throw new UserError('اختار مرحلة أو اكتب رسالة.');
      if (!isUuid(shipmentId)) throw new UserError('الشحنة غير موجودة.');

      const { rows: orders } = await client.query<{ id: string; status: OrderStatus }>(
        `SELECT id, status FROM orders
         WHERE shipment_id = $1 AND status <> 'delivered'
         ORDER BY id
         FOR UPDATE`,
        [shipmentId],
      );
      if (!orders.length) throw new UserError('مفيش في الشحنة طلبات لسه ما اتسلمتش.');

      for (const order of orders) {
        if (message) await addTracking(client, order.id, admin.id, message);
        if (status && status !== order.status) {
          await client.query('UPDATE orders SET status = $2 WHERE id = $1', [order.id, status]);
          await recordOrderEvent(client, {
            orderId: order.id,
            adminId: admin.id,
            type: 'status_changed',
            from: order.status,
            to: status,
          });
        }
      }
      return `تم تحديث ${orders.length} طلب، والعملاء شايفين التحديث.`;
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}
