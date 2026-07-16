import { Request, Response } from "express";
import { RailName } from "../types";
import { getRail } from "../rails";
import { transactionService } from "../orchestration/transaction.service";
import { whatsAppClient } from "../whatsapp/client";
import { messages } from "../whatsapp/messages";
import { logger } from "../utils/logger";

/**
 * Generic handler for "a rail called us back". Each rail has its own route
 * (see routes/index.ts) but they all funnel through this same function —
 * the only rail-specific part is which adapter's parseWebhook() runs.
 */
export function handleRailWebhook(rail: RailName) {
  return async (req: Request, res: Response): Promise<void> => {
    res.sendStatus(200); // acknowledge immediately

    try {
      const adapter = getRail(rail);
      const event = adapter.parseWebhook(req.body);
      const tx = await transactionService.applyWebhookEvent(event);

      if (!tx) return;

      if (event.status === "settled") {
        await whatsAppClient.sendText(tx.customerMsisdn, messages.paymentSettled(tx.money));
      } else if (event.status === "failed") {
        await whatsAppClient.sendText(tx.customerMsisdn, messages.paymentFailed());
      }

      logger.info({ rail, transactionId: tx.id, status: event.status }, "Rail webhook processed");
    } catch (err) {
      logger.error({ err, rail }, "Error processing rail webhook");
    }
  };
}
