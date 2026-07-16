import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Bank settlement adapter — STUB, disabled by default.
 *
 * Covers merchant-side settlement into bank accounts (Equity EazzyAPI,
 * KCB Buni, Ecobank's developer platform). These are group-level API
 * programs; whether they're actually provisioned for the South Sudan
 * subsidiary specifically has not been confirmed (see docs/rails-status.md
 * and the outreach emails drafted for each bank).
 *
 * This rail is primarily for merchant payout/settlement rather than
 * consumer-facing request-to-pay, so requestToPay here may end up mapping
 * to a disbursement/transfer call instead once a specific bank's API is
 * confirmed and chosen.
 */
export class BankRailAdapter implements RailAdapter {
  readonly name = "bank_rail";

  isAvailable(): boolean {
    return config.rails.bankRail.enabled && Boolean(config.rails.bankRail.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "bank_rail",
      new Error("No bank API confirmed live for South Sudan yet. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "bank_rail",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
