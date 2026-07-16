import axios from "axios";
import { randomUUID } from "crypto";
import { config } from "../../config";
import { logger } from "../../utils/logger";
import { RailRequestError } from "../../utils/errors";
import { PaymentRequest, PaymentRequestResult, RailWebhookEvent } from "../../types";
import { RailAdapter } from "../rail.interface";

/**
 * MTN Mobile Money (MoMo) Collections adapter.
 *
 * Reference: https://momodeveloper.mtn.com
 *
 * Flow:
 *  1. Obtain a short-lived access token (Basic auth with API user + API key).
 *  2. POST /collection/v1_0/requesttopay to trigger a USSD/PIN prompt on the
 *     customer's phone.
 *  3. MTN calls MTN_MOMO_CALLBACK_URL when the customer approves/declines.
 *
 * This is a working skeleton: the HTTP calls are structured correctly
 * against MTN's documented Collections API, but has not been run against
 * a live sandbox yet. Verify field names and headers against the current
 * MTN MoMo developer portal before going live.
 */
export class MtnMomoAdapter implements RailAdapter {
  readonly name = "mtn_momo";

  isAvailable(): boolean {
    return (
      config.rails.mtnMomo.enabled &&
      Boolean(config.rails.mtnMomo.subscriptionKey) &&
      Boolean(config.rails.mtnMomo.apiUser) &&
      Boolean(config.rails.mtnMomo.apiKey)
    );
  }

  private async getAccessToken(): Promise<string> {
    const { baseUrl, apiUser, apiKey, subscriptionKey } = config.rails.mtnMomo;
    const credentials = Buffer.from(`${apiUser}:${apiKey}`).toString("base64");

    const response = await axios.post(
      `${baseUrl}/collection/token/`,
      {},
      {
        headers: {
          Authorization: `Basic ${credentials}`,
          "Ocp-Apim-Subscription-Key": subscriptionKey,
        },
      }
    );
    return response.data.access_token as string;
  }

  async requestToPay(req: PaymentRequest): Promise<PaymentRequestResult> {
    const { baseUrl, subscriptionKey, targetEnvironment, callbackUrl } = config.rails.mtnMomo;
    const referenceId = randomUUID();

    // MTN's sandbox environment only accepts EUR as a test currency,
    // regardless of the real target currency (SSP/USD). This substitution
    // is scoped to exactly this outbound call — the transaction record
    // and everything else in the app still correctly stores/uses the real
    // currency the customer was actually charged in. Remove this branch
    // entirely once pointed at MTN's production environment, where the
    // real currency should be sent as-is.
    const outboundCurrency = targetEnvironment === "sandbox" ? "EUR" : req.money.currency;
    if (targetEnvironment === "sandbox" && req.money.currency !== "EUR" as any) {
      logger.warn(
        { real: req.money.currency },
        "MTN sandbox only accepts EUR; substituting for this request only. Transaction record keeps the real currency."
      );
    }

    try {
      const token = await this.getAccessToken();

      await axios.post(
        `${baseUrl}/collection/v1_0/requesttopay`,
        {
          amount: req.money.amount.toString(),
          currency: outboundCurrency,
          externalId: req.transactionId,
          payer: {
            partyIdType: "MSISDN",
            partyId: req.customerMsisdn,
          },
          payerMessage: req.note ?? "Payment via Faida Pay",
          payeeNote: req.callbackReference,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "X-Reference-Id": referenceId,
            "X-Target-Environment": targetEnvironment,
            "Ocp-Apim-Subscription-Key": subscriptionKey,
            "X-Callback-Url": callbackUrl,
            "Content-Type": "application/json",
          },
        }
      );

      return {
        rail: "mtn_momo",
        rail_reference: referenceId,
        status: "requested",
      };
    } catch (err) {
      logger.error({ err }, "MTN MoMo requestToPay failed");
      throw new RailRequestError("mtn_momo", err);
    }
  }

  parseWebhook(payload: unknown): RailWebhookEvent {
    // MTN's callback shape (per public docs): { referenceId, status, financialTransactionId, ... }
    const body = payload as Record<string, any>;
    const statusMap: Record<string, RailWebhookEvent["status"]> = {
      SUCCESSFUL: "settled",
      FAILED: "failed",
      PENDING: "requested",
    };

    return {
      rail: "mtn_momo",
      rail_reference: body.referenceId ?? body.externalId ?? "unknown",
      callbackReference: body.payeeNote,
      status: statusMap[body.status] ?? "failed",
      raw: payload,
    };
  }
}
