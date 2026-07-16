import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Zain M-Gurush adapter — STUB.
 *
 * Zain South Sudan runs a live mobile money product (M-Gurush) with
 * cross-border remittance, but no public developer/API documentation was
 * found at the time this scaffold was written. Do not build against
 * assumed endpoints — confirm the actual API contract with Zain South
 * Sudan directly (see the outreach email drafted for this purpose),
 * then fill in requestToPay/parseWebhook to match what they provide.
 *
 * This class exists so the orchestration layer already has a slot to
 * route into once the real contract is known — no call sites elsewhere
 * in the codebase need to change.
 */
export class ZainMgurushAdapter implements RailAdapter {
  readonly name = "zain_mgurush";

  isAvailable(): boolean {
    return config.rails.zainMgurush.enabled && Boolean(config.rails.zainMgurush.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "zain_mgurush",
      new Error("Zain M-Gurush API contract not yet confirmed. See adapter file comment.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    // Placeholder shape — replace once Zain's actual callback format is known.
    const body = payload as Record<string, any>;
    return {
      rail: "zain_mgurush",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
