BEGIN;

ALTER TABLE orders DROP COLUMN total_egp;
ALTER TABLE orders ADD COLUMN total_egp numeric(12,2) NOT NULL
  GENERATED ALWAYS AS (items_subtotal_egp + service_fee_egp + shipping_fee_egp) STORED;

ALTER TABLE orders DROP COLUMN payment_fee_egp;

COMMIT;
