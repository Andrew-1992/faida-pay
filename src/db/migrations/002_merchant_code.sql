-- Adds a short, human-readable merchant code — what customers actually
-- reference when paying (e.g. "pay FAI4B2 100"), separate from the
-- internal UUID primary key. Additive on purpose: 001_init.sql may
-- already be applied in a running environment, so schema changes from
-- here on live in their own numbered file rather than editing 001.
--
-- Run via: npx ts-node scripts/migrate.ts

ALTER TABLE merchants ADD COLUMN IF NOT EXISTS code TEXT;

-- Partial unique index rather than a NOT NULL + UNIQUE constraint: allows
-- this migration to run safely even if merchants already exist without a
-- code (none should, this early on, but it costs nothing to be safe).
-- Application code always sets code on insert going forward.
CREATE UNIQUE INDEX IF NOT EXISTS idx_merchants_code
  ON merchants (code)
  WHERE code IS NOT NULL;
