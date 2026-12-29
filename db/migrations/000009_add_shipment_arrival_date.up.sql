BEGIN;

-- The day the shipment really reached Egypt, next to the expected one.
ALTER TABLE shipments ADD COLUMN actual_arrival_date date;

COMMIT;
