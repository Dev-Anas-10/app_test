'use server';

import { redirect } from 'next/navigation';
import { type ActionState, UNEXPECTED_ERROR, text } from '@/lib/action';
import { transaction } from '@/lib/db';
import { getUser } from '@/lib/session';
import { GOVERNORATES } from './governorates';
import { openCart } from './sealed-cart';

/** Accepts Arabic digits, spaces and the +20 prefix. Returns 01xxxxxxxxx or null. */
function readPhone(value: string): string | null {
  const phone = value
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/\D/g, '')
    .replace(/^(?:00)?20(?=1)/, '0');
  return /^01[0125]\d{8}$/.test(phone) ? phone : null;
}

/** Turns the customer's cart into an order for the admin to review. */
export async function sendOrder(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getUser();
  if (!user) redirect('/login');

  const sealed = form.get('cart');
  const opened = typeof sealed === 'string' ? openCart(sealed, user.id) : null;
  if (!opened) return { error: 'الأسعار بقالها فترة. استخرجي السلة تاني عشان تتحدّث.' };

  const name = text(form, 'name', 100);
  const phone = readPhone(text(form, 'phone', 30));
  const governorate = text(form, 'governorate', 50);
  const address = text(form, 'address', 500);
  const notes = text(form, 'notes', 1000);
  if (!name) return { error: 'اكتبي اسم المستلم.' };
  if (!phone) return { error: 'اكتبي رقم موبايل مصري صحيح، زي 01012345678.' };
  if (!GOVERNORATES.includes(governorate)) return { error: 'اختاري المحافظة.' };
  if (!address) return { error: 'اكتبي عنوان التوصيل بالتفصيل.' };

  const { cart, orderId } = opened;
  try {
    await transaction(async (client) => {
      const { rowCount } = await client.query(
        `INSERT INTO orders
           (id, user_id, customer_name, customer_phone, shipping_governorate, shipping_address,
            customer_notes, source_input, source_url, cart_share_code, cart_group_id,
            sar_to_egp_rate, profit_margin_percent, service_fee_percent,
            items_subtotal_egp, service_fee_egp, shipping_fee_egp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id) DO NOTHING`,
        [
          orderId,
          user.id,
          name,
          phone,
          governorate,
          address,
          notes || null,
          cart.link,
          cart.sourceUrl,
          cart.shareCode,
          cart.groupId,
          cart.pricing.sar_to_egp_rate,
          cart.pricing.profit_margin_percent,
          cart.pricing.service_fee_percent,
          cart.subtotal,
          cart.serviceFee,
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
      // Remembered so the next order's form is already filled in.
      await client.query(
        'UPDATE users SET phone = $2, governorate = $3, address = $4 WHERE id = $1',
        [user.id, phone, governorate, address],
      );
    });
  } catch (error) {
    console.error('Sending the order failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect(`/order-sent?id=${orderId}`);
}
