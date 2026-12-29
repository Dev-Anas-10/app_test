BEGIN;

CREATE TYPE shipment_status AS ENUM (
  'preparing',
  'purchased',
  'in_transit',
  'customs',
  'arrived_local',
  'out_for_delivery',
  'completed'
);

CREATE SEQUENCE shipment_number_seq START WITH 1001;

-- A batch that groups several paid orders for international shipping.
CREATE TABLE shipments (
  id                      uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_number         text            NOT NULL DEFAULT ('SHP-' || nextval('shipment_number_seq')),
  name                    text            NOT NULL,
  status                  shipment_status NOT NULL DEFAULT 'preparing',
  max_items               integer         NOT NULL DEFAULT 50,
  max_orders              integer         NOT NULL DEFAULT 15,
  carrier                 text,
  tracking_number         text,
  tracking_url            text,
  estimated_arrival_date  date,
  admin_notes             text,
  created_at              timestamptz     NOT NULL DEFAULT now(),
  updated_at              timestamptz     NOT NULL DEFAULT now(),

  CONSTRAINT shipments_shipment_number_key UNIQUE (shipment_number),
  CONSTRAINT shipments_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT shipments_max_items_positive CHECK (max_items > 0),
  CONSTRAINT shipments_max_orders_positive CHECK (max_orders > 0)
);

ALTER SEQUENCE shipment_number_seq OWNED BY shipments.shipment_number;

CREATE INDEX shipments_status_created_at_idx ON shipments (status, created_at DESC);

CREATE TRIGGER shipments_set_updated_at
  BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
