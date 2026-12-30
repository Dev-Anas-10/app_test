BEGIN;

-- The dashboard now uses four statuses: preparing, purchased, in_transit and
-- arrived_local. The others all come after reaching Egypt.
UPDATE shipments
SET status = 'arrived_local'
WHERE status IN ('customs', 'out_for_delivery', 'completed');

COMMIT;
