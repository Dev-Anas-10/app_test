import { query } from '@/lib/db';

const EVERY_MS = 5 * 60 * 1000;

/**
 * Deletes the orders whose time to pay ended more than 24 hours ago. An order
 * with a transfer on record stays, even a rejected one, as proof of what the
 * customer sent. The database does not allow deleting those either.
 */
async function deleteExpiredOrders(): Promise<void> {
  try {
    const deleted = await query<{ order_number: string }>(
      `DELETE FROM orders o
       WHERE o.status = 'awaiting_payment'
         AND o.payment_due_at < now() - interval '24 hours'
         AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id)
       RETURNING o.order_number`,
    );
    if (deleted.length) {
      const numbers = deleted.map((order) => order.order_number).join(', ');
      console.log(`Deleted expired orders: ${numbers}`);
    }
  } catch (error) {
    console.error('Deleting expired orders failed:', error);
  }
}

/** Cleans up now, and then every few minutes for as long as the server runs. */
export function startOrderCleanup(): void {
  void deleteExpiredOrders();
  setInterval(deleteExpiredOrders, EVERY_MS).unref();
}
