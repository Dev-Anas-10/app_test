'use server';

import { redirect } from 'next/navigation';
import { readContact } from '@/features/account/contact';
import { type ActionState, UNEXPECTED_ERROR, text } from '@/lib/action';
import { transaction } from '@/lib/db';
import { getUser } from '@/lib/session';
import { amountDue, paymentFee } from './amounts';
import { PAYABLE_ORDER_COLUMNS, type PayableOrder, type PaymentMethod } from './queries';

/** A problem whose message is written for the customer. */
class PaymentProblem extends Error {}

/** Records a transfer the customer says they made, for the admin to check. */
export async function submitPayment(
  orderId: string,
  _state: ActionState,
  form: FormData,
): Promise<ActionState> {
  const user = await getUser();
  if (!user) redirect('/login');

  const accountId = text(form, 'account', 50);
  const plan = text(form, 'plan', 10);
  const reference = text(form, 'reference', 100);
  if (plan !== 'full' && plan !== 'deposit') return { error: 'اختاري هتدفعي كام.' };
  if (!accountId) return { error: 'اختاري طريقة الدفع.' };
  if (!reference) return { error: 'اكتبي رقم عملية الدفع.' };

  try {
    await transaction(async (client) => {
      // Locked first, so pressing the button twice records one payment.
      await client.query('SELECT 1 FROM orders WHERE id::text = $1 FOR UPDATE', [orderId]);
      const { rows: orders } = await client.query<PayableOrder>(
        `SELECT ${PAYABLE_ORDER_COLUMNS} FROM orders o WHERE o.id::text = $1 AND o.user_id = $2`,
        [orderId, user.id],
      );
      const order = orders[0];
      if (order?.status !== 'awaiting_payment') {
        throw new PaymentProblem('الطلب ده مش مستني دفع دلوقتي. حدّثي الصفحة.');
      }
      if (order.is_late) {
        throw new PaymentProblem('مهلة الدفع انتهت. تواصلي معانا من زرار الدعم قبل ما تحوّلي.');
      }
      // The admin may have changed the price while this page was open.
      if (Number(form.get('total')) !== order.total_egp) {
        throw new PaymentProblem('إجمالي الطلب اتغيّر. حدّثي الصفحة وراجعي المبلغ الجديد.');
      }

      const { rows: accounts } = await client.query<{ method: PaymentMethod }>(
        'SELECT method FROM payment_accounts WHERE id::text = $1 AND is_active',
        [accountId],
      );
      if (!accounts[0]) throw new PaymentProblem('طريقة الدفع دي مش متاحة. اختاري طريقة تانية.');

      const fee = paymentFee(accounts[0].method, order.total_egp);

      const contact = readContact(form, true);
      if ('error' in contact) throw new PaymentProblem(contact.error);
      const address = [contact.phone, contact.governorate, contact.address];
      await client.query(
        `UPDATE orders
         SET status = 'payment_under_review', payment_plan = $2, customer_name = $3,
             customer_phone = $4, shipping_governorate = $5, shipping_address = $6,
             payment_fee_egp = $7
         WHERE id = $1`,
        [order.id, plan, contact.name, ...address, fee],
      );
      // Remembered so the next order's form is already filled in.
      await client.query(
        'UPDATE users SET phone = $2, governorate = $3, address = $4 WHERE id = $1',
        [user.id, ...address],
      );

      await client.query(
        `INSERT INTO payments (order_id, method, amount_egp, transaction_reference)
         VALUES ($1, $2, $3, $4)`,
        [order.id, accounts[0].method, amountDue(plan, order.total_egp) + fee, reference],
      );
      await client.query(
        `INSERT INTO order_events
           (order_id, event_type, from_status, to_status, actor_type, actor_user_id)
         SELECT id, 'payment_submitted', $2, status, 'customer', $3 FROM orders WHERE id = $1`,
        [order.id, order.status, user.id],
      );
    });
  } catch (error) {
    if (error instanceof PaymentProblem) return { error: error.message };
    console.error('Submitting the payment failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect(`/orders/${orderId}`);
}
