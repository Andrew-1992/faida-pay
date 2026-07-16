import axios from "axios";
import { config } from "../config";
import { logger } from "../utils/logger";

const GRAPH_BASE = "https://graph.facebook.com/v20.0";

/**
 * Thin wrapper around the WhatsApp Business Cloud API. Only the calls
 * Faida Pay actually needs — extend as new message types are required.
 */
class WhatsAppClient {
  private get endpoint(): string {
    return `${GRAPH_BASE}/${config.whatsapp.phoneNumberId}/messages`;
  }

  private get headers() {
    return {
      Authorization: `Bearer ${config.whatsapp.accessToken}`,
      "Content-Type": "application/json",
    };
  }

  async sendText(to: string, body: string): Promise<void> {
    try {
      await axios.post(
        this.endpoint,
        {
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body },
        },
        { headers: this.headers }
      );
    } catch (err) {
      logger.error({ err, to }, "Failed to send WhatsApp text message");
      throw err;
    }
  }

  /**
   * Sends an interactive "Pay" button. Tapping it triggers a webhook
   * event back to whatsapp/webhook.controller.ts with the button payload.
   */
  async sendPayButton(to: string, amountLabel: string, payload: string): Promise<void> {
    try {
      await axios.post(
        this.endpoint,
        {
          messaging_product: "whatsapp",
          to,
          type: "interactive",
          interactive: {
            type: "button",
            body: { text: `Confirm payment of ${amountLabel}?` },
            action: {
              buttons: [
                { type: "reply", reply: { id: payload, title: "Pay now" } },
              ],
            },
          },
        },
        { headers: this.headers }
      );
    } catch (err) {
      logger.error({ err, to }, "Failed to send WhatsApp pay button");
      throw err;
    }
  }
}

export const whatsAppClient = new WhatsAppClient();
