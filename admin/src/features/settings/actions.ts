'use server';

import { revalidatePath } from 'next/cache';
import type { PoolClient } from 'pg';
import { recordOrderEvent } from '@/features/orders/events';
import { type ActionState, UserError, runAction } from '@/lib/action';
import { requireAdmin } from '@/lib/auth';
import { query, transaction } from '@/lib/db';
import {
  optionalDate,
  optionalNumber,
  optionalText,
  optionalUrl,
  requiredNumber,
  requiredText,
} from '@/lib/form';
import { ACCOUNT_METHOD, isKeyOf } from '@/lib/labels';

interface Pricing {
  rate: number;
  margin: number;
  serviceFee: number;
  shippingFee: number;
}

/**
 * Applies new pricing to orders that nobody has approved yet. Items without a
 * SAR price keep the price an admin typed. Returns how many totals changed.
 */
async function repriceUnreviewedOrders(
  client: PoolClient,
  adminId: string,
  { rate, margin, serviceFee, shippingFee }: Pricing,
): Promise<number> {
  const { rows: before } = await client.query<{ id: string; total_egp: number }>(
    `SELECT id, total_egp FROM orders WHERE status = 'pending_review' ORDER BY id FOR UPDATE`,
  );
  if (!before.length) return 0;
  const ids = before.map((order) => order.id);

  await client.query(
    `UPDATE order_items item
     SET unit_price_egp = priced.unit_price,
         original_unit_price_egp =
           CASE WHEN priced.original_price > priced.unit_price THEN priced.original_price END
     FROM (
       SELECT id,
              greatest(1, round(unit_price_sar * $2::numeric * (1 + $3::numeric / 100))) AS unit_price,
              round(original_unit_price_sar * $2::numeric * (1 + $3::numeric / 100)) AS original_price
       FROM order_items
       WHERE order_id = ANY($1::uuid[]) AND unit_price_sar IS NOT NULL
     ) priced
     WHERE item.id = priced.id`,
    [ids, rate, margin],
  );

  const { rows: after } = await client.query<{ id: string; total_egp: number }>(
    `UPDATE orders
     SET sar_to_egp_rate = $2::numeric,
         profit_margin_percent = $3::numeric,
         service_fee_percent = $4::numeric,
         shipping_fee_egp = $5::numeric,
         items_subtotal_egp = sums.subtotal,
         service_fee_egp = round(sums.subtotal * $4::numeric / 100)
     FROM (
       SELECT o.id,
              coalesce(sum(i.line_total_egp) FILTER (WHERE i.status = 'available'), 0) AS subtotal
       FROM orders o
       LEFT JOIN order_items i ON i.order_id = o.id
       WHERE o.id = ANY($1::uuid[])
       GROUP BY o.id
     ) sums
     WHERE orders.id = sums.id
     RETURNING orders.id, orders.total_egp`,
    [ids, rate, margin, serviceFee, shippingFee],
  );

  const oldTotals = new Map(before.map((order) => [order.id, order.total_egp]));
  let changed = 0;
  for (const order of after) {
    const oldTotal = oldTotals.get(order.id);
    if (oldTotal === undefined || oldTotal === order.total_egp) continue;
    changed += 1;
    await recordOrderEvent(client, {
      orderId: order.id,
      adminId,
      type: 'price_updated',
      note: 'تغيير إعدادات التسعير',
      details: { old_total: oldTotal, new_total: order.total_egp },
    });
  }
  return changed;
}

export async function updatePricing(_state: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();

  const result = await runAction(() =>
    transaction(async (client) => {
      const pricing: Pricing = {
        rate: requiredNumber(form, 'rate', 'سعر الريال', { min: 0.01, max: 10_000 }),
        margin: requiredNumber(form, 'margin', 'هامش الربح', { min: 0, max: 1000 }),
        serviceFee: requiredNumber(form, 'serviceFee', 'رسوم الخدمة', { min: 0, max: 100 }),
        shippingFee: requiredNumber(form, 'shippingFee', 'رسوم الشحن', { min: 0, max: 100_000 }),
      };
      const paymentWindow = requiredNumber(form, 'paymentWindow', 'مهلة الدفع', {
        min: 5,
        max: 10_080,
        integer: true,
      });

      const { rows } = await client.query<{ changed: boolean }>(
        `SELECT (sar_to_egp_rate, profit_margin_percent, service_fee_percent, shipping_fee_egp)
                IS DISTINCT FROM ($1::numeric(10,4), $2::numeric(6,2), $3::numeric(5,2), $4::numeric(12,2))
                AS changed
         FROM store_settings
         FOR UPDATE`,
        [pricing.rate, pricing.margin, pricing.serviceFee, pricing.shippingFee],
      );
      await client.query(
        `UPDATE store_settings
         SET sar_to_egp_rate = $1, profit_margin_percent = $2, service_fee_percent = $3,
             shipping_fee_egp = $4, payment_window_minutes = $5`,
        [pricing.rate, pricing.margin, pricing.serviceFee, pricing.shippingFee, paymentWindow],
      );
      if (!rows[0]?.changed) return 'تم حفظ الإعدادات.';

      const count = await repriceUnreviewedOrders(client, admin.id, pricing);
      return `تم حفظ التسعير وتحديث ${count} طلب بانتظار المراجعة.`;
    }),
  );

  revalidatePath('/', 'layout');
  return result;
}

export async function updateSupport(_state: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();

  const result = await runAction(async () => {
    await query(
      `UPDATE store_settings
       SET support_phone = $1, support_whatsapp = $2, support_email = $3, support_hours = $4`,
      [
        optionalText(form, 'phone'),
        optionalText(form, 'whatsapp'),
        optionalText(form, 'email'),
        optionalText(form, 'hours'),
      ],
    );
    return 'تم حفظ بيانات الدعم.';
  });

  revalidatePath('/settings');
  return result;
}

/** Updates the bar on the homepage about the shipment that closes next. */
export async function updateShipmentNotice(
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const result = await runAction(async () => {
    const enabled = form.get('enabled') === 'on';
    const message = optionalText(form, 'text');
    if (enabled && !message) throw new UserError('اكتب نص الشريط الأول.');
    await query(
      `UPDATE store_settings
       SET shipment_notice_enabled = $1, shipment_notice_text = $2,
           shipment_notice_percent = $3, shipment_notice_closes_on = $4`,
      [
        enabled,
        message,
        optionalNumber(form, 'percent', 'نسبة الاكتمال', { min: 0, max: 100, integer: true }),
        optionalDate(form, 'closesOn', 'تاريخ القفل'),
      ],
    );
    return enabled ? 'تم الحفظ، والشريط ظاهر للعملاء.' : 'تم الحفظ، والشريط مخفي.';
  });

  revalidatePath('/settings');
  return result;
}

/** Adds a payment account, or updates it when `accountId` is given. */
export async function savePaymentAccount(
  accountId: string | null,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const result = await runAction(async () => {
    const method = form.get('method');
    if (!isKeyOf(ACCOUNT_METHOD, method)) throw new UserError('اختار طريقة الدفع.');
    const values = [
      method,
      requiredText(form, 'identifier', 'رقم المحفظة أو عنوان إنستاباي'),
      optionalText(form, 'name'),
      optionalUrl(form, 'paymentUrl', 'رابط الدفع'),
      optionalText(form, 'instructions'),
      form.get('isActive') === 'on',
    ];

    const [duplicate] = await query(
      `SELECT 1 FROM payment_accounts
       WHERE method = $1 AND account_identifier = $2 AND id IS DISTINCT FROM $3::uuid`,
      [values[0], values[1], accountId],
    );
    if (duplicate) throw new UserError('الحساب ده مضاف بالفعل.');

    if (accountId) {
      await query(
        `UPDATE payment_accounts
         SET method = $1, account_identifier = $2, account_name = $3, payment_url = $4,
             instructions = $5, is_active = $6
         WHERE id = $7`,
        [...values, accountId],
      );
      return 'تم حفظ الحساب.';
    }
    await query(
      `INSERT INTO payment_accounts
         (method, account_identifier, account_name, payment_url, instructions, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6,
               (SELECT coalesce(max(sort_order), 0) + 1 FROM payment_accounts))`,
      values,
    );
    return 'تمت إضافة الحساب.';
  });

  revalidatePath('/settings');
  return result;
}
