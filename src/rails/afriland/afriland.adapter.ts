import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Afriland First Bank adapter — STUB, disabled by default.
 *
 * Afriland First Bank South Sudan PLC is a licensed bank (Bank of South
 * Sudan operating license, 24 May 2012), headquartered in Juba, part of
 * the wider Afriland First Group active across nine African countries.
 *
 * Worth noting precisely: sources on their WhatsApp Banking offering
 * disagree. Some describe it as already part of their service lineup;
 * an itemized services listing explicitly tags it "WhatsApp Banking
 * (very soon)" — i.e. not live as of that listing. Treat as unconfirmed
 * until verified directly, same as every other rail in this file.
 *
 * Also worth being precise about what "WhatsApp Banking" here would
 * actually mean for Faida Pay: if/when live, it's Afriland's own
 * WhatsApp-based channel to their customers — a separate bot on a
 * separate number, not something Faida Pay plugs into directly. The
 * integration point that matters for this adapter is still their
 * backend settlement/disbursement API (once confirmed), not their
 * customer-facing WhatsApp channel. No outreach has been sent yet.
 *
 * Role: merchant-side settlement, same reasoning as the other bank
 * adapters — requestToPay would map to a disbursement/transfer call
 * once the real API contract is known, not a literal "request to pay."
 */
export class AfrilandAdapter implements RailAdapter {
  readonly name = "afriland";

  isAvailable(): boolean {
    return config.rails.afriland.enabled && Boolean(config.rails.afriland.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "afriland",
      new Error("No Afriland First Bank API confirmed live for South Sudan yet. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "afriland",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
