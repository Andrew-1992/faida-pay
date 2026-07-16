import { randomUUID } from "crypto";
import { getRail } from "../rails";
import { resolveRailForMsisdn } from "./router";
import { logger } from "../utils/logger";
import { RailNotAvailableError } from "../utils/errors";
import { Money, PaymentRequestResult, RailName, RailWebhookEvent } from "../types";
import { transactionRepository, TransactionRecord } from "../db/repositories/transaction.repository";

/**
 * This is the one place the WhatsApp layer and the rail webhook layer both
 * call into. Neither of them should ever import a rail adapter directly.
 *
 * Backed by Postgres via transactionRepository — see
 * src/db/repositories/transaction.repository.ts and
 * src/db/migrations/001_init.sql for the schema.
 */
export class TransactionService {
  /**
   * Create a transaction and immediately push a request-to-pay to the
   * correct rail, determined automatically from the customer's phone
   * number unless a rail is explicitly forced (e.g. merchant preference).
   */
  async createAndRequestPayment(params: {
    merchantId: string;
    customerMsisdn: string;
    money: Money;
    note?: string;
    forceRail?: RailName;
  }): Promise<{ transactionId: string; result: PaymentRequestResult }> {
    const transactionId = randomUUID();
    const rail = params.forceRail ?? resolveRailForMsisdn(params.customerMsisdn);
    const adapter = getRail(rail);

    if (!adapter.isAvailable()) {
      throw new RailNotAvailableError(rail);
    }

    await transactionRepository.create({
      id: transactionId,
      merchantId: params.merchantId,
      customerMsisdn: params.customerMsisdn,
      money: params.money,
      rail,
      status: "pending",
    });

    const result = await adapter.requestToPay({
      transactionId,
      merchantId: params.merchantId,
      customerMsisdn: params.customerMsisdn,
      money: params.money,
      note: params.note,
      callbackReference: transactionId,
    });

    await transactionRepository.updateStatus(transactionId, {
      status: result.status,
      railReference: result.rail_reference,
    });

    logger.info({ transactionId, rail, status: result.status }, "Payment request created");
    return { transactionId, result };
  }

  /**
   * Called by the rail webhook layer once it has normalized an incoming
   * callback into a RailWebhookEvent. Looks up the transaction and updates
   * its status; the WhatsApp layer polls or is notified from here to send
   * the customer/merchant a confirmation message.
   */
  async applyWebhookEvent(event: RailWebhookEvent): Promise<TransactionRecord | undefined> {
    const transactionId = event.callbackReference;
    if (!transactionId) {
      logger.warn({ event }, "Webhook event missing callbackReference; cannot match transaction");
      return undefined;
    }

    const existing = await transactionRepository.findById(transactionId);
    if (!existing) {
      logger.warn({ transactionId }, "Webhook event references unknown transaction");
      return undefined;
    }

    return transactionRepository.updateStatus(transactionId, { status: event.status });
  }

  async getTransaction(id: string): Promise<TransactionRecord | undefined> {
    return transactionRepository.findById(id);
  }
}

export const transactionService = new TransactionService();
