BEGIN;

CREATE TYPE payment_status AS ENUM ('submitted', 'verified', 'rejected');

-- One row per transfer a customer reports. A rejected one stays as history
-- and the customer's next attempt is a new row.
CREATE TABLE payments (
  id                     uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id               uuid           NOT NULL REFERENCES orders (id) ON DELETE RESTRICT,
  method                 payment_method NOT NULL,
  status                 payment_status NOT NULL DEFAULT 'submitted',
  amount_egp             numeric(12,2)  NOT NULL,
  sender_identifier      text           NOT NULL,
  transaction_reference  text,
  receipt_url            text,
  admin_note             text,
  reviewed_by            uuid           REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at            timestamptz,
  submitted_at           timestamptz    NOT NULL DEFAULT now(),
  updated_at             timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT payments_amount_positive CHECK (amount_egp > 0),
  CONSTRAINT payments_sender_not_blank CHECK (btrim(sender_identifier) <> ''),
  CONSTRAINT payments_review_consistent CHECK ((status = 'submitted') = (reviewed_at IS NULL))
);

COMMENT ON COLUMN payments.amount_egp IS 'The order total at the moment the customer submitted the payment.';
COMMENT ON COLUMN payments.sender_identifier IS 'Phone number or InstaPay address the money was sent from.';
COMMENT ON COLUMN payments.receipt_url IS 'Location of an optional receipt image. Never store the image itself here.';

CREATE INDEX payments_order_id_submitted_at_idx ON payments (order_id, submitted_at DESC);
CREATE INDEX payments_transaction_reference_idx ON payments (transaction_reference)
  WHERE transaction_reference IS NOT NULL;

-- An order can have only one payment that is waiting for review or verified.
CREATE UNIQUE INDEX payments_one_active_per_order_idx ON payments (order_id)
  WHERE status IN ('submitted', 'verified');

CREATE TRIGGER payments_set_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
