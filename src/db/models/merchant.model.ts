/**
 * Superseded by the real schema in src/db/migrations/001_init.sql and
 * 002_merchant_code.sql, and the real queries in
 * src/db/repositories/merchant.repository.ts. Kept only as a quick
 * reference for the row shape.
 */
export interface MerchantRow {
  id: string;
  name: string;
  whatsapp_number: string;
  code: string | null;
  default_settlement_rail: string | null;
  created_at: Date;
}
