import express from "express";
import pinoHttp from "pino-http";
import { config } from "./config";
import { logger } from "./utils/logger";
import { router } from "./routes";
import { assertDatabaseConnection } from "./db/client";

const app = express();

app.use(express.json());
app.use(pinoHttp({ logger }));
app.use(router);

async function start() {
  try {
    await assertDatabaseConnection();
    logger.info("Database connection OK");
  } catch (err) {
    logger.error({ err }, "Could not connect to the database — check DATABASE_URL in .env");
    process.exit(1);
  }

  app.listen(config.port, () => {
    logger.info(`Faida Pay listening on port ${config.port} (${config.env})`);
  });
}

start();
