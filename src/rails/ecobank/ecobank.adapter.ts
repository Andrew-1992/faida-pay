import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Ecobank adapter — STUB, disabled by default.
 *
 * Ecobank Group runs a pan-African digital/mobile banking platform with a
 * group-level developer program. Whether that API is actually provisioned
 * for the South Sudan subsidiary specifically has not been confirmed —
 * see docs/rails-status.md and the outreach email drafted for Ecobank
 * South Sudan.
 *
 * Role: primarily merchant-side settlement (a shop cashing out to a bank
 * account), not consumer-facing request-to-pay — banks don't have the
 * same USSD/PIN collection flow mobile money rails do. requestToPay here
 * would likely end up mapping to a disbursement/transfer call once the
 * real API contract is known, not a literal "request to pay."
 */
export class EcobankAdapter implements RailAdapter {
  readonly name = "ecobank";

  isAvailable(): boolean {
    return config.rails.ecobank.enabled && Boolean(config.rails.ecobank.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "ecobank",
      new Error("No Ecobank API confirmed live for South Sudan yet. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "ecobank",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
