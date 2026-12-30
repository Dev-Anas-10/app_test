# Luvera database

PostgreSQL 13 or newer. The migrations are plain SQL and need no extensions.

## Tables

| Table | Purpose | Belongs to |
|---|---|---|
| `users` | Customers and admins, with one saved address | |
| `store_settings` | Pricing, payment window and support contacts (one row) | |
| `payment_accounts` | InstaPay and wallet accounts customers pay to | |
| `shipments` | Batches that group paid orders. The dashboard uses the statuses `preparing`, `purchased`, `in_transit` and `arrived_local`, and no longer uses the limits, carrier or tracking columns | |
| `orders` | Customer orders, with their own rates and totals | `users`, `shipments` |
| `order_items` | Products in an order | `orders` |
| `payments` | Transfers reported by customers | `orders` |
| `order_events` | History of each order | `orders` |
| `order_tracking_updates` | Tracking messages the admin writes for the customer | `orders` |

## Order statuses

`pending_review` → `awaiting_payment` → `payment_under_review` → `paid` → `purchasing` → `shipped` → `delivered`

An order can also end as `rejected` or `cancelled`. A rejected first payment returns the order to `awaiting_payment`.

`orders.payment_plan` says how the customer pays: `full`, or `deposit` for half now and the rest in cash on delivery. That cash is a second row in `payments`, with the method `cash_on_delivery`. `orders.payment_fee_egp` is the Vodafone Cash fee and is part of `total_egp`. What is left to pay is always `total_egp` minus the verified payments.

## Conventions

- Names are `snake_case`, and tables are plural.
- Money columns end in their currency: `_egp` or `_sar`.
- Times are `timestamptz` and end in `_at`. Dates end in `_date`.
- Constraints and indexes start with their table name.

## Migrations

Each step has an `.up.sql` file that applies it and a `.down.sql` file that undoes it. Run `up` files in ascending order and `down` files in descending order, each once. A `down` file permanently deletes the data in its tables.

With `psql`, from this folder:

```powershell
psql -v ON_ERROR_STOP=1 -d "$env:DATABASE_URL" -f migrations/000001_create_users.up.sql
```

With Docker, the `app` container applies whatever is new each time it starts (`admin/scripts/migrate.mjs`), and records it in the `applied_migrations` table. To add a migration, put the next numbered pair of files here and start the containers again. Each `.up.sql` file must end with `COMMIT;`.

The file names also match the format used by `golang-migrate`.

Never edit a migration that has already been applied. Add a new one with the next number.
