import { randomInt } from "crypto";
import { pool } from "../client";

export interface AgentRecord {
  id: string;
  name: string;
  whatsappNumber: string;
  code: string;
  createdAt: Date;
}

interface AgentRow {
  id: string;
  name: string;
  whatsapp_number: string;
  code: string | null;
  created_at: Date;
}

function rowToRecord(row: AgentRow): AgentRecord {
  return {
    id: row.id,
    name: row.name,
    whatsappNumber: row.whatsapp_number,
    code: row.code ?? "",
    createdAt: row.created_at,
  };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

function generateCode(): string {
  let code = "AGN";
  for (let i = 0; i < 4; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

export class AgentRepository {
  async register(params: { name: string; whatsappNumber: string }): Promise<AgentRecord> {
    const maxAttempts = 5;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const code = generateCode();
      try {
        const { rows } = await pool.query<AgentRow>(
          `INSERT INTO agents (name, whatsapp_number, code)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [params.name, params.whatsappNumber, code]
        );
        return rowToRecord(rows[0]);
      } catch (err: any) {
        const isUniqueViolation = err?.code === "23505";
        const isCodeCollision = isUniqueViolation && err?.constraint?.includes("code");
        if (isCodeCollision && attempt < maxAttempts - 1) continue;
        throw err;
      }
    }
    throw new Error("Failed to generate a unique agent code after several attempts");
  }

  async findByWhatsappNumber(whatsappNumber: string): Promise<AgentRecord | undefined> {
    const { rows } = await pool.query<AgentRow>(
      `SELECT * FROM agents WHERE whatsapp_number = $1`,
      [whatsappNumber]
    );
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }

  async findByCode(code: string): Promise<AgentRecord | undefined> {
    const { rows } = await pool.query<AgentRow>(
      `SELECT * FROM agents WHERE code = $1`,
      [code.toUpperCase()]
    );
    return rows[0] ? rowToRecord(rows[0]) : undefined;
  }
}

export const agentRepository = new AgentRepository();
