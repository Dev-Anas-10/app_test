BEGIN;

-- What the payment method costs the customer, such as the Vodafone Cash fee.
-- It is part of the order's total, so what is left to pay stays correct.
ALTER TABLE orders
  ADD COLUMN payment_fee_egp numeric(12,2) NOT NULL DEFAULT 0,
  ADD CONSTRAINT orders_payment_fee_valid CHECK (payment_fee_egp >= 0);

ALTER TABLE orders DROP COLUMN total_egp;
ALTER TABLE orders ADD COLUMN total_egp numeric(12,2) NOT NULL
  GENERATED ALWAYS AS (
    items_subtotal_egp + service_fee_egp + shipping_fee_egp + payment_fee_egp
  ) STORED;

COMMENT ON COLUMN orders.payment_fee_egp IS 'Set when the customer submits a payment, and back to 0 if that payment is rejected.';

COMMIT;
