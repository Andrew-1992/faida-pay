import { pool } from "../client";
import { Money, RailName, TransactionStatus } from "../../types";

export interface TransactionRecord {
  id: string;
  merchantId: string;
  customerMsisdn: string;
  money: Money;
  rail: RailName;
  railReference?: string;
  status: TransactionStatus;
  createdAt: Date;
  updatedAt: Date;
}

interface TransactionRow {
  id: string;
  merchant_id: string;
  customer_msisdn: string;
  amount: string;
  currency: "SSP" | "USD";
  rail: RailName;
  rail_reference: string | null;
  status: TransactionStatus;
  created_at: Date;
  updated_at: Date;
}

function rowToRecord(row: TransactionRow): TransactionRecord {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    customerMsisdn: row.customer_msisdn,
    money: { amount: Number(row.amount), currency: row.currency },
    rail: row.rail,
    railReference: row.rail_reference ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class TransactionRepository {
  async create(tx: {
    id: string;
    merchantId: string;
    customerMsisdn: string;
    money: Money;
    rail: RailName;
    status: TransactionStatus;
  }): Promise<TransactionRecord> {
    const { rows } = await pool.query<TransactionRow>(
      `INSERT INTO transactions (id, merchant_id, customer_msisdn, amount, currency, rail, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [tx.id, tx.merchantId, tx.customerMsisdn, tx.money.amount, tx.money.currency, tx.rail, tx.status]
    );
    return rowToRecord(rows[0]);
  }

  async updateStatus(
    id: string,
    patch: { status: TransactionStatus; railReference?: string }
  ): Promise<TransactionRecord | undefined> {
    const { rows } = await pool.query<TransactionRow>(
      `UPDATE transactions
       SET status = $2, rail_reference = COALESCE($3, rail_reference), updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [id, patch.status, patch.railReference ?? null]
    );
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }

  async findById(id: string): Promise<TransactionRecord | undefined> {
    const { rows } = await pool.query<TransactionRow>(`SELECT * FROM transactions WHERE id = $1`, [id]);
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }
}

export const transactionRepository = new TransactionRepository();
