import { config } from "../../config";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * Digitel mobile money adapter — STUB, disabled by default.
 *
 * As of this scaffold, Digitel's "Mobile Financial Services" maturity in
 * South Sudan is unconfirmed — public sources disagree on whether it's a
 * live wallet product or still in development (see docs/rails-status.md).
 * Do not enable this rail or implement real HTTP calls until that's
 * verified directly with Digitel.
 */
export class DigitelMoneyAdapter implements RailAdapter {
  readonly name = "digitel_money";

  isAvailable(): boolean {
    return config.rails.digitelMoney.enabled && Boolean(config.rails.digitelMoney.apiKey);
  }

  async requestToPay(_req: PaymentRequest): Promise<PaymentRequestResult> {
    throw new RailRequestError(
      "digitel_money",
      new Error("Digitel mobile money status unconfirmed. See docs/rails-status.md.")
    );
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    const body = payload as Record<string, any>;
    return {
      rail: "digitel_money",
      rail_reference: body?.reference ?? "unknown",
      status: "failed",
      raw: payload,
    };
  }
}
