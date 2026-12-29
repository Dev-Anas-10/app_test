BEGIN;

-- Customers now send an order for review first, and give their contact details
-- when they pay.
ALTER TABLE orders
  ALTER COLUMN customer_phone DROP NOT NULL,
  ALTER COLUMN shipping_address DROP NOT NULL,
  ADD CONSTRAINT orders_contact_known_when_paying CHECK (
    status IN ('pending_review', 'awaiting_payment', 'rejected', 'cancelled')
    OR (customer_phone IS NOT NULL AND shipping_address IS NOT NULL)
  );

-- Customers now identify a transfer by its transaction number.
ALTER TABLE payments ALTER COLUMN sender_identifier DROP NOT NULL;

-- An order can be paid in parts, so it can have several verified payments, but
-- still only one waiting for review.
DROP INDEX payments_one_active_per_order_idx;
CREATE UNIQUE INDEX payments_one_submitted_per_order_idx ON payments (order_id)
  WHERE status = 'submitted';

COMMENT ON COLUMN payments.amount_egp IS 'What the customer chose to pay: all of what was left, or half of the total.';

COMMIT;
