import { Pool } from "pg";
import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * Single shared connection pool for the whole app. Repositories import
 * this rather than each managing their own connection.
 */
export const pool = new Pool({ connectionString: config.database.url });

pool.on("error", (err) => {
  logger.error({ err }, "Unexpected Postgres pool error");
});

/**
 * Quick connectivity check — call this at startup so a bad DATABASE_URL
 * fails loudly and immediately instead of surfacing as a confusing error
 * on the first real request.
 */
export async function assertDatabaseConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
  } finally {
    client.release();
  }
}
