import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { pool } from "../src/db/client";
import { logger } from "../src/utils/logger";

/**
 * Runs every .sql file in src/db/migrations, in filename order.
 * Deliberately simple: no migration-tracking table yet, so this is safe
 * to re-run since every statement in 001_init.sql uses IF NOT EXISTS.
 * Add a schema_migrations tracking table before writing a second
 * migration that isn't naturally idempotent.
 */
async function main() {
  const migrationsDir = join(__dirname, "..", "src", "db", "migrations");
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    logger.info(`Running migration: ${file}`);
    const sql = readFileSync(join(migrationsDir, file), "utf-8");
    await pool.query(sql);
  }

  logger.info("All migrations applied successfully.");
  await pool.end();
}

main().catch((err) => {
  logger.error({ err }, "Migration failed");
  process.exit(1);
});
