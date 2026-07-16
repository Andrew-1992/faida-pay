import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../types";

/**
 * Every payment rail (MTN MoMo, Zain M-Gurush, Digitel, bank APIs, ...)
 * implements this interface. The orchestration layer never talks to a
 * rail's native API directly — it only ever calls these three methods.
 *
 * Adding a new rail later means writing one class that implements this
 * interface and registering it in rails/index.ts. Nothing else in the
 * codebase should need to change.
 */
export interface RailAdapter {
  readonly name: string;

  /** Whether this rail is currently enabled and configured. */
  isAvailable(): boolean;

  /** Initiate a request-to-pay / collection against a customer. */
  requestToPay(req: PaymentRequest): Promise<PaymentRequestResult>;

  /**
   * Normalize this rail's native webhook/callback payload into the
   * shared RailWebhookEvent shape the orchestration layer understands.
   */
  parseWebhook(payload: unknown): RailWebhookEvent;
}
