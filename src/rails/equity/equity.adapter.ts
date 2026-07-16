import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Equity Bank adapter — STUB, disabled by default.
 *
 * Equity Bank South Sudan operates under Equity Group's Eazzy digital
 * banking suite (EazzyAPI, EazzyBiz, Eazzy Remittance). Whether that API
 * is provisioned for the South Sudan subsidiary specifically has not been
 * confirmed — see docs/rails-status.md and the outreach email drafted for
 * Equity Bank South Sudan.
 *
 * Role: merchant-side settlement, same reasoning as the other bank
 * adapters — requestToPay would map to a disbursement/transfer call once
 * the real API contract is known, not a literal "request to pay."
 */
export class EquityAdapter implements RailAdapter {
  readonly name = "equity";

  isAvailable(): boolean {
    return config.rails.equity.enabled && Boolean(config.rails.equity.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "equity",
      new Error("No Equity API confirmed live for South Sudan yet. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "equity",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
