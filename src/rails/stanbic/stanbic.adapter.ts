import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Stanbic Bank adapter — STUB, disabled by default.
 *
 * Stanbic Bank South Sudan (part of Standard Bank Group) has a confirmed
 * physical presence in Juba, and Standard Bank Group runs a group-wide
 * API Marketplace (developer.standardbank.com/APIMarketplace) covering
 * payments products across its African footprint. Whether that program
 * is provisioned for the South Sudan branch specifically has not been
 * confirmed — no outreach has been sent to Stanbic yet (unlike Equity,
 * KCB, and Ecobank). See docs/rails-status.md.
 *
 * Role: merchant-side settlement, same reasoning as the Ecobank adapter —
 * banks don't have a mobile-money-style customer collection flow, so
 * requestToPay would map to a disbursement/transfer call once real API
 * details are known.
 */
export class StanbicAdapter implements RailAdapter {
  readonly name = "stanbic";

  isAvailable(): boolean {
    return config.rails.stanbic.enabled && Boolean(config.rails.stanbic.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "stanbic",
      new Error("No Stanbic API confirmed live for South Sudan yet. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "stanbic",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
