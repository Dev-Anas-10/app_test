BEGIN;

-- Shared by every table that has an updated_at column.
CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TYPE user_role AS ENUM ('customer', 'admin');

CREATE TABLE users (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name       text        NOT NULL,
  email           text        NOT NULL,
  password_hash   text,
  google_subject  text,
  role            user_role   NOT NULL DEFAULT 'customer',
  phone           text,
  governorate     text,
  address         text,
  avatar_url      text,
  last_login_at   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_google_subject_key UNIQUE (google_subject),
  CONSTRAINT users_full_name_not_blank CHECK (btrim(full_name) <> ''),
  CONSTRAINT users_email_format CHECK (email = lower(btrim(email)) AND email LIKE '%_@_%'),
  CONSTRAINT users_has_login_method CHECK (password_hash IS NOT NULL OR google_subject IS NOT NULL)
);

COMMENT ON COLUMN users.email IS 'Always stored trimmed and in lower case.';
COMMENT ON COLUMN users.google_subject IS 'The "sub" claim of a Google ID token that the server has verified.';

CREATE TRIGGER users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
