'use server';

import { redirect } from 'next/navigation';
import { type ActionState, UNEXPECTED_ERROR, text } from '@/lib/action';
import { transaction } from '@/lib/db';
import { getUser } from '@/lib/session';
import { openCart } from './sealed-cart';
import { MAX_QUANTITY, calculateTotals } from './totals';

/** Turns the customer's cart into an order for the admin to review. */
export async function sendOrder(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getUser();
  if (!user) redirect('/login');

  const sealed = form.get('cart');
  const opened = typeof sealed === 'string' ? openCart(sealed, user.id) : null;
  if (!opened) return { error: 'الأسعار بقالها فترة. استخرجي السلة تاني عشان تتحدّث.' };

  const notes = text(form, 'notes', 1000);
  const { cart, orderId } = opened;
  // The quantities are the one part of the cart the customer may change.
  for (const [index, item] of cart.items.entries()) {
    if (!item.available) continue;
    const quantity = Number(form.get(`quantity:${index}`));
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { error: `الكمية لازم تكون من 1 إلى ${MAX_QUANTITY}.` };
    }
    item.quantity = quantity;
  }
  const { subtotal, serviceFee } = calculateTotals(cart);

  try {
    await transaction(async (client) => {
      const { rowCount } = await client.query(
        `INSERT INTO orders
           (id, user_id, customer_name, customer_notes, source_input, source_url,
            cart_share_code, cart_group_id,
            sar_to_egp_rate, profit_margin_percent, service_fee_percent,
            items_subtotal_egp, service_fee_egp, shipping_fee_egp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (id) DO NOTHING`,
        [
          orderId,
          user.id,
          user.full_name,
          notes || null,
          cart.link,
          cart.sourceUrl,
          cart.shareCode,
          cart.groupId,
          cart.pricing.sar_to_egp_rate,
          cart.pricing.profit_margin_percent,
          cart.pricing.service_fee_percent,
          subtotal,
          serviceFee,
          cart.pricing.shipping_fee_egp,
        ],
      );
      // This cart was already sent, for example by pressing the button twice.
      if (!rowCount) return;

      for (const [index, item] of cart.items.entries()) {
        await client.query(
          `INSERT INTO order_items
             (order_id, position, status, shein_goods_id, shein_sku, name, image_url, product_url,
              color, size, quantity, unit_price_sar, original_unit_price_sar,
              unit_price_egp, original_unit_price_egp)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
          [
            orderId,
            index + 1,
            item.available ? 'available' : 'out_of_stock',
            item.goodsId,
            item.sku,
            item.name,
            item.image,
            item.url,
            item.color,
            item.size,
            item.quantity,
            item.priceSar,
            item.originalPriceSar,
            item.priceEgp,
            item.originalPriceEgp,
          ],
        );
      }
      await client.query(
        `INSERT INTO order_events (order_id, event_type, to_status, actor_type, actor_user_id)
         VALUES ($1, 'order_created', 'pending_review', 'customer', $2)`,
        [orderId, user.id],
      );
    });
  } catch (error) {
    console.error('Sending the order failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect(`/order-sent?id=${orderId}`);
}
