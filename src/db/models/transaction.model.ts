/**
 * Placeholder schema for the transactions table. Wire this up to a real
 * ORM/query builder (Prisma, Drizzle, Knex) once a database is chosen —
 * orchestration/transaction.service.ts currently uses an in-memory Map
 * with this exact shape, so swapping in a real store means replacing
 * that Map with queries against this table, not redesigning the fields.
 *
 * Suggested SQL (Postgres):
 *
 * CREATE TABLE transactions (
 *   id UUID PRIMARY KEY,
 *   merchant_id UUID NOT NULL REFERENCES merchants(id),
 *   customer_msisdn TEXT NOT NULL,
 *   amount NUMERIC(14, 2) NOT NULL,
 *   currency TEXT NOT NULL CHECK (currency IN ('SSP', 'USD')),
 *   rail TEXT NOT NULL,
 *   rail_reference TEXT,
 *   status TEXT NOT NULL,
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 *   updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
 * );
 */
export interface TransactionRow {
  id: string;
  merchant_id: string;
  customer_msisdn: string;
  amount: string; // numeric comes back as string from most Postgres drivers
  currency: "SSP" | "USD";
  rail: string;
  rail_reference: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
}
