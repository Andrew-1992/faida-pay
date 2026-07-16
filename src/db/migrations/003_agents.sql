-- Adds agents — people who onboard merchants in the field — and links
-- merchants to whichever agent registered them, for attribution/commission
-- tracking later. Additive on purpose, same reasoning as 002_merchant_code.sql.
--
-- Run via: npx ts-node scripts/migrate.ts

CREATE TABLE IF NOT EXISTS agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL UNIQUE,
  code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_agents_code
  ON agents (code)
  WHERE code IS NOT NULL;

-- No foreign key to agents(id), matching the existing pragmatic approach on
-- transactions.merchant_id (see 001_init.sql) — agent_code is nullable
-- (self-registered merchants have no agent) and unenforced at the DB level.
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS agent_code TEXT;
