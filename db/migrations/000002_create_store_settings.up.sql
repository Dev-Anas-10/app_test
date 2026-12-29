BEGIN;

CREATE TYPE payment_method AS ENUM ('instapay', 'vodafone_cash', 'other_wallet');

-- Holds exactly one row.
CREATE TABLE store_settings (
  id                      smallint      PRIMARY KEY DEFAULT 1,
  sar_to_egp_rate         numeric(10,4) NOT NULL DEFAULT 15,
  profit_margin_percent   numeric(6,2)  NOT NULL DEFAULT 10,
  service_fee_percent     numeric(5,2)  NOT NULL DEFAULT 0,
  shipping_fee_egp        numeric(12,2) NOT NULL DEFAULT 0,
  payment_window_minutes  integer       NOT NULL DEFAULT 60,
  support_phone           text,
  support_whatsapp        text,
  support_email           text,
  support_hours           text,
  updated_at              timestamptz   NOT NULL DEFAULT now(),

  CONSTRAINT store_settings_single_row CHECK (id = 1),
  CONSTRAINT store_settings_rate_positive CHECK (sar_to_egp_rate > 0),
  CONSTRAINT store_settings_margin_valid CHECK (profit_margin_percent >= 0),
  CONSTRAINT store_settings_service_fee_valid CHECK (service_fee_percent BETWEEN 0 AND 100),
  CONSTRAINT store_settings_shipping_fee_valid CHECK (shipping_fee_egp >= 0),
  CONSTRAINT store_settings_payment_window_positive CHECK (payment_window_minutes > 0)
);

COMMENT ON COLUMN store_settings.profit_margin_percent IS 'Included in each item price, not shown to the customer as a fee.';
COMMENT ON COLUMN store_settings.payment_window_minutes IS 'How long an approved price stays payable.';

CREATE TRIGGER store_settings_set_updated_at
  BEFORE UPDATE ON store_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- The default values match the pricing saved in the old website.
INSERT INTO store_settings (id) VALUES (1);

-- The accounts customers transfer money to.
CREATE TABLE payment_accounts (
  id                  uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  method              payment_method NOT NULL,
  account_name        text,
  account_identifier  text           NOT NULL,
  payment_url         text,
  instructions        text,
  is_active           boolean        NOT NULL DEFAULT true,
  sort_order          integer        NOT NULL DEFAULT 0,
  created_at          timestamptz    NOT NULL DEFAULT now(),
  updated_at          timestamptz    NOT NULL DEFAULT now(),

  CONSTRAINT payment_accounts_method_identifier_key UNIQUE (method, account_identifier),
  CONSTRAINT payment_accounts_identifier_not_blank CHECK (btrim(account_identifier) <> '')
);

COMMENT ON COLUMN payment_accounts.account_identifier IS 'InstaPay address or wallet phone number.';

CREATE TRIGGER payment_accounts_set_updated_at
  BEFORE UPDATE ON payment_accounts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
