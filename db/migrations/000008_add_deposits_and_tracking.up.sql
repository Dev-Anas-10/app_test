BEGIN;

-- Used for the rest of a deposit order, collected by the courier.
ALTER TYPE payment_method ADD VALUE 'cash_on_delivery';

-- How the customer chose to pay: everything now, or half now and the rest on delivery.
CREATE TYPE payment_plan AS ENUM ('full', 'deposit');

ALTER TABLE orders ADD COLUMN payment_plan payment_plan;

UPDATE orders o
SET payment_plan = CASE
  WHEN (SELECT coalesce(sum(p.amount_egp), 0) FROM payments p
        WHERE p.order_id = o.id AND p.status <> 'rejected') >= o.total_egp
  THEN 'full'::payment_plan
  ELSE 'deposit'::payment_plan
END
WHERE status NOT IN ('pending_review', 'awaiting_payment', 'rejected', 'cancelled');

ALTER TABLE orders ADD CONSTRAINT orders_payment_plan_known_when_paying CHECK (
  status IN ('pending_review', 'awaiting_payment', 'rejected', 'cancelled')
  OR payment_plan IS NOT NULL
);

-- What the admin tells the customer about where the order is.
CREATE TABLE order_tracking_updates (
  id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id    uuid        NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  message     text        NOT NULL,
  created_by  uuid        REFERENCES users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT order_tracking_updates_message_not_blank CHECK (btrim(message) <> '')
);

CREATE INDEX order_tracking_updates_order_id_idx ON order_tracking_updates (order_id, created_at);

-- The bar on the homepage about the shipment that closes next.
ALTER TABLE store_settings
  ADD COLUMN shipment_notice_enabled    boolean NOT NULL DEFAULT false,
  ADD COLUMN shipment_notice_text       text,
  ADD COLUMN shipment_notice_percent    integer,
  ADD COLUMN shipment_notice_closes_on  date,
  ADD CONSTRAINT store_settings_shipment_notice_percent_valid
    CHECK (shipment_notice_percent BETWEEN 0 AND 100);

COMMENT ON COLUMN store_settings.shipment_notice_percent IS 'How full the shipment is.';

COMMIT;
