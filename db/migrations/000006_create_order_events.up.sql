BEGIN;

CREATE TYPE order_event_type AS ENUM (
  'order_created',
  'status_changed',
  'price_updated',
  'payment_submitted',
  'payment_verified',
  'payment_rejected',
  'shipment_assigned',
  'shipment_removed'
);

-- The history of an order. Rows are added and never edited.
CREATE TABLE order_events (
  id             bigint           GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id       uuid             NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  event_type     order_event_type NOT NULL,
  from_status    order_status,
  to_status      order_status,
  actor_type     actor_type       NOT NULL,
  actor_user_id  uuid             REFERENCES users (id) ON DELETE SET NULL,
  note           text,
  details        jsonb            NOT NULL DEFAULT '{}'::jsonb,
  created_at     timestamptz      NOT NULL DEFAULT now(),

  CONSTRAINT order_events_status_change_complete CHECK (
    event_type <> 'status_changed' OR (from_status IS NOT NULL AND to_status IS NOT NULL)
  )
);

COMMENT ON COLUMN order_events.details IS 'Extra values for the event, such as the old and new total of a price update.';

CREATE INDEX order_events_order_id_created_at_idx ON order_events (order_id, created_at);

COMMIT;
