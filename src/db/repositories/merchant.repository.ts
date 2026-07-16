import { randomInt } from "crypto";
import { pool } from "../client";
import { RailName } from "../../types";

export interface MerchantRecord {
  id: string;
  name: string;
  whatsappNumber: string;
  code: string;
  agentCode?: string;
  defaultSettlementRail?: RailName;
  createdAt: Date;
}

interface MerchantRow {
  id: string;
  name: string;
  whatsapp_number: string;
  code: string | null;
  agent_code: string | null;
  default_settlement_rail: RailName | null;
  created_at: Date;
}

function rowToRecord(row: MerchantRow): MerchantRecord {
  return {
    id: row.id,
    name: row.name,
    whatsappNumber: row.whatsapp_number,
    code: row.code ?? "",
    agentCode: row.agent_code ?? undefined,
    defaultSettlementRail: row.default_settlement_rail ?? undefined,
    createdAt: row.created_at,
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I — avoids look-alike confusion when read aloud or texted

function generateCode(): string {
  let code = "FAI";
  for (let i = 0; i < 4; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

export class MerchantRepository {
  /**
   * Registers a new merchant, retrying on the rare code collision.
   * Codes are short (FAI + 4 chars from a 33-symbol alphabet — ~1.3M
   * combinations) which is plenty for an early merchant base without
   * needing longer, harder-to-type codes.
   */
  async register(params: { name: string; whatsappNumber: string; agentCode?: string }): Promise<MerchantRecord> {
    const maxAttempts = 5;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const code = generateCode();
      try {
        const { rows } = await pool.query<MerchantRow>(
          `INSERT INTO merchants (name, whatsapp_number, code, agent_code)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [params.name, params.whatsappNumber, code, params.agentCode ?? null]
        );
        return rowToRecord(rows[0]);
      } catch (err: any) {
        // 23505 = unique_violation. Could be the code (rare, retry) or the
        // whatsapp_number (this number already has a merchant — not
        // retryable, surface it as-is).
        const isUniqueViolation = err?.code === "23505";
        const isCodeCollision = isUniqueViolation && err?.constraint?.includes("code");
        if (isCodeCollision && attempt < maxAttempts - 1) continue;
        throw err;
      }
    }
    throw new Error("Failed to generate a unique merchant code after several attempts");
  }

  async findByCode(code: string): Promise<MerchantRecord | undefined> {
    const { rows } = await pool.query<MerchantRow>(
      `SELECT * FROM merchants WHERE code = $1`,
      [code.toUpperCase()]
    );
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }

  async findByWhatsappNumber(whatsappNumber: string): Promise<MerchantRecord | undefined> {
    const { rows } = await pool.query<MerchantRow>(
      `SELECT * FROM merchants WHERE whatsapp_number = $1`,
      [whatsappNumber]
    );
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }
}

export const merchantRepository = new MerchantRepository();
