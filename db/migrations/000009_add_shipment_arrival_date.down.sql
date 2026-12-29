BEGIN;

ALTER TABLE shipments DROP COLUMN actual_arrival_date;

COMMIT;
