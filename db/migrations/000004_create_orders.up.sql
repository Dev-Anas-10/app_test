BEGIN;

CREATE TYPE order_status AS ENUM (
  'pending_review',
  'awaiting_payment',
  'payment_under_review',
  'paid',
  'purchasing',
  'shipped',
  'delivered',
  'rejected',
  'cancelled'
);

CREATE TYPE order_item_status AS ENUM ('available', 'out_of_stock', 'rejected');

CREATE TYPE actor_type AS ENUM ('customer', 'admin', 'system');

CREATE SEQUENCE order_number_seq START WITH 10001;

CREATE TABLE orders (
  id                     uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number           text          NOT NULL DEFAULT ('LV-' || nextval('order_number_seq')),
  user_id                uuid          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  shipment_id            uuid          REFERENCES shipments (id) ON DELETE SET NULL,
  status                 order_status  NOT NULL DEFAULT 'pending_review',

  -- Contact details as entered for this order
  customer_name          text          NOT NULL,
  customer_phone         text          NOT NULL,
  shipping_governorate   text,
  shipping_address       text          NOT NULL,
  customer_notes         text,

  -- SHEIN source
  source_input           text          NOT NULL,
  source_url             text          NOT NULL,
  cart_share_code        text,
  cart_group_id          text,

  -- Rates and totals for this order. Estimates until price_locked_at is set.
  sar_to_egp_rate        numeric(10,4) NOT NULL,
  profit_margin_percent  numeric(6,2)  NOT NULL,
  service_fee_percent    numeric(5,2)  NOT NULL,
  items_subtotal_egp     numeric(12,2) NOT NULL,
  service_fee_egp        numeric(12,2) NOT NULL,
  shipping_fee_egp       numeric(12,2) NOT NULL,
  total_egp              numeric(12,2) NOT NULL
    GENERATED ALWAYS AS (items_subtotal_egp + service_fee_egp + shipping_fee_egp) STORED,
  price_locked_at        timestamptz,
  payment_due_at         timestamptz,

  -- Admin review
  admin_comment          text,
  rejection_reason       text,
  reviewed_by            uuid          REFERENCES users (id) ON DELETE SET NULL,
  reviewed_at            timestamptz,

  -- Cancellation
  cancelled_by           actor_type,
  cancelled_at           timestamptz,
  cancellation_reason    text,

  -- Delivery inside Egypt
  delivery_carrier          text,
  delivery_tracking_number  text,
  delivery_tracking_url     text,
  delivery_note             text,
  estimated_delivery_date   date,

  created_at             timestamptz   NOT NULL DEFAULT now(),
  updated_at             timestamptz   NOT NULL DEFAULT now(),

  CONSTRAINT orders_order_number_key UNIQUE (order_number),
  CONSTRAINT orders_customer_name_not_blank CHECK (btrim(customer_name) <> ''),
  CONSTRAINT orders_customer_phone_not_blank CHECK (btrim(customer_phone) <> ''),
  CONSTRAINT orders_shipping_address_not_blank CHECK (btrim(shipping_address) <> ''),
  CONSTRAINT orders_rate_positive CHECK (sar_to_egp_rate > 0),
  CONSTRAINT orders_margin_valid CHECK (profit_margin_percent >= 0),
  CONSTRAINT orders_service_fee_percent_valid CHECK (service_fee_percent BETWEEN 0 AND 100),
  CONSTRAINT orders_amounts_valid CHECK (
    items_subtotal_egp >= 0 AND service_fee_egp >= 0 AND shipping_fee_egp >= 0
  ),
  CONSTRAINT orders_approved_price_locked CHECK (
    status IN ('pending_review', 'rejected', 'cancelled') OR price_locked_at IS NOT NULL
  ),
  CONSTRAINT orders_awaiting_payment_has_due_time CHECK (
    status <> 'awaiting_payment' OR payment_due_at IS NOT NULL
  ),
  CONSTRAINT orders_cancellation_consistent CHECK (
    (status = 'cancelled') = (cancelled_at IS NOT NULL)
    AND (status = 'cancelled') = (cancelled_by IS NOT NULL)
  ),
  CONSTRAINT orders_only_paid_in_shipment CHECK (
    shipment_id IS NULL OR status IN ('paid', 'purchasing', 'shipped', 'delivered')
  )
);

COMMENT ON COLUMN orders.source_input IS 'Exactly what the customer pasted.';
COMMENT ON COLUMN orders.items_subtotal_egp IS 'Sum of line_total_egp for items with status available. Calculated by the server.';
COMMENT ON COLUMN orders.payment_due_at IS 'Must be renewed when a payment is rejected, so the customer can try again.';

ALTER SEQUENCE order_number_seq OWNED BY orders.order_number;

CREATE INDEX orders_user_id_created_at_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_at_idx ON orders (status, created_at DESC);
CREATE INDEX orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX orders_customer_phone_idx ON orders (customer_phone);
CREATE INDEX orders_shipment_id_idx ON orders (shipment_id) WHERE shipment_id IS NOT NULL;
CREATE INDEX orders_payment_due_at_idx ON orders (payment_due_at) WHERE status = 'awaiting_payment';

CREATE TRIGGER orders_set_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE order_items (
  id                       uuid              PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id                 uuid              NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  position                 integer           NOT NULL,
  status                   order_item_status NOT NULL DEFAULT 'available',

  -- Product details copied from SHEIN
  shein_goods_id           text,
  shein_sku                text,
  name                     text              NOT NULL,
  image_url                text,
  product_url              text,
  color                    text,
  size                     text,
  quantity                 integer           NOT NULL DEFAULT 1,

  -- Prices for one unit. Original prices are set only when there is a discount.
  unit_price_sar           numeric(12,2),
  original_unit_price_sar  numeric(12,2),
  unit_price_egp           numeric(12,2),
  original_unit_price_egp  numeric(12,2),
  line_total_egp           numeric(12,2) GENERATED ALWAYS AS (quantity * unit_price_egp) STORED,

  admin_comment            text,
  created_at               timestamptz       NOT NULL DEFAULT now(),
  updated_at               timestamptz       NOT NULL DEFAULT now(),

  CONSTRAINT order_items_order_id_position_key UNIQUE (order_id, position),
  CONSTRAINT order_items_position_positive CHECK (position > 0),
  CONSTRAINT order_items_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT order_items_quantity_positive CHECK (quantity > 0),
  CONSTRAINT order_items_prices_positive CHECK (unit_price_sar > 0 AND unit_price_egp > 0),
  CONSTRAINT order_items_original_prices_higher CHECK (
    original_unit_price_sar > unit_price_sar AND original_unit_price_egp > unit_price_egp
  )
);

COMMENT ON COLUMN order_items.shein_goods_id IS 'Not unique within an order: two sizes of one product share it.';
COMMENT ON COLUMN order_items.unit_price_egp IS 'NULL means the price could not be read and an admin must set it before approval.';

CREATE TRIGGER order_items_set_updated_at
  BEFORE UPDATE ON order_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
