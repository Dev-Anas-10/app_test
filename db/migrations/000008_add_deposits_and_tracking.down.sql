BEGIN;

ALTER TABLE store_settings
  DROP COLUMN shipment_notice_enabled,
  DROP COLUMN shipment_notice_text,
  DROP COLUMN shipment_notice_percent,
  DROP COLUMN shipment_notice_closes_on;

DROP TABLE order_tracking_updates;

ALTER TABLE orders DROP COLUMN payment_plan;
DROP TYPE payment_plan;

-- PostgreSQL cannot remove a value from an enum, so the type is rebuilt.
UPDATE payments SET method = 'other_wallet' WHERE method = 'cash_on_delivery';
ALTER TYPE payment_method RENAME TO payment_method_old;
CREATE TYPE payment_method AS ENUM ('instapay', 'vodafone_cash', 'other_wallet');
ALTER TABLE payments ALTER COLUMN method TYPE payment_method USING method::text::payment_method;
ALTER TABLE payment_accounts
  ALTER COLUMN method TYPE payment_method USING method::text::payment_method;
DROP TYPE payment_method_old;

COMMIT;
