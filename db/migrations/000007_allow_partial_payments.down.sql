BEGIN;

-- Fails if an order already has two verified payments, because the older
-- schema cannot hold them.
DROP INDEX payments_one_submitted_per_order_idx;
CREATE UNIQUE INDEX payments_one_active_per_order_idx ON payments (order_id)
  WHERE status IN ('submitted', 'verified');

COMMENT ON COLUMN payments.amount_egp IS 'The order total at the moment the customer submitted the payment.';

UPDATE payments SET sender_identifier = 'unknown' WHERE sender_identifier IS NULL;
ALTER TABLE payments ALTER COLUMN sender_identifier SET NOT NULL;

UPDATE orders SET customer_phone = 'unknown' WHERE customer_phone IS NULL;
UPDATE orders SET shipping_address = 'unknown' WHERE shipping_address IS NULL;
ALTER TABLE orders
  DROP CONSTRAINT orders_contact_known_when_paying,
  ALTER COLUMN customer_phone SET NOT NULL,
  ALTER COLUMN shipping_address SET NOT NULL;

COMMIT;
