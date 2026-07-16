-- Faida Pay initial schema.
-- Run via: npx ts-node scripts/migrate.ts

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL UNIQUE,
  default_settlement_rail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- merchant_id is plain TEXT with no foreign key for now, deliberately.
-- Merchant onboarding doesn't exist yet (merchants are currently just an
-- opaque string ID passed around), so enforcing a foreign key here would
-- block transaction creation entirely. Once merchant onboarding is built,
-- add: ALTER TABLE transactions ADD CONSTRAINT fk_merchant
--        FOREIGN KEY (merchant_id) REFERENCES merchants(id);
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY,
  merchant_id TEXT NOT NULL,
  customer_msisdn TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('SSP', 'USD')),
  rail TEXT NOT NULL,
  rail_reference TEXT,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_merchant_id ON transactions (merchant_id);
CREATE INDEX IF NOT EXISTS idx_transactions_rail_reference ON transactions (rail_reference);
