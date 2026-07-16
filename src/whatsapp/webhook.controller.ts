import { Request, Response } from "express";
import { config } from "../config";
import { logger } from "../utils/logger";
import { transactionService } from "../orchestration/transaction.service";
import { resolveRailForMsisdn, normalizeMsisdn } from "../orchestration/router";
import { merchantRepository } from "../db/repositories/merchant.repository";
import { agentRepository } from "../db/repositories/agent.repository";
import { whatsAppClient } from "./client";
import { messages } from "./messages";
import { UnknownProviderError } from "../utils/errors";
import { RailName } from "../types";

/**
 * GET handler for Meta's webhook verification handshake.
 * https://developers.facebook.com/docs/graph-api/webhooks/getting-started
 */
export function verifyWebhook(req: Request, res: Response): void {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === config.whatsapp.verifyToken) {
    res.status(200).send(challenge);
    return;
  }
  res.sendStatus(403);
}

/**
 * POST handler for inbound WhatsApp events (messages, button replies).
 * This is intentionally minimal — a real bot would have a proper
 * conversation/state layer. This shows the two flows that matter for the
 * payment MVP: a merchant registering, and a customer tapping "Pay now".
 */
export async function handleIncomingMessage(req: Request, res: Response): Promise<void> {
  // Always acknowledge quickly; WhatsApp retries aggressively on non-2xx.
  res.sendStatus(200);

  try {
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const message = change?.messages?.[0];
    if (!message) return; // status updates, not a user message

    const from = message.from as string; // sender's MSISDN
    const buttonReplyId = message?.interactive?.button_reply?.id;

    if (buttonReplyId?.startsWith("pay:")) {
      const [, merchantCode, amount, currency, forcedRail] = buttonReplyId.split(":");
      await handlePayButtonTap(
        from,
        merchantCode,
        Number(amount),
        currency as "SSP" | "USD",
        forcedRail ? (forcedRail as RailName) : undefined
      );
      return;
    }

    const text = (message?.text?.body as string | undefined)?.trim();

    const registerAgentMatch = text?.match(/^register\s+agent\s+(.+)/i);
    if (registerAgentMatch) {
      await handleRegisterAgent(from, registerAgentMatch[1].trim());
      return;
    }

    // Agent-assisted registration: "register merchant <name> for <phone>".
    // Checked before the plain self-service pattern since it's more specific.
    const registerForMatch = text?.match(/^register\s+merchant\s+(.+?)\s+for\s+([+\d][\d\s-]{6,})$/i);
    if (registerForMatch) {
      await handleAgentRegisterMerchant(from, registerForMatch[1].trim(), registerForMatch[2]);
      return;
    }

    const registerMerchantMatch = text?.match(/^register\s+merchant\s+(.+)/i);
    if (registerMerchantMatch) {
      await handleRegisterMerchant(from, registerMerchantMatch[1].trim());
      return;
    }

    const payMatch = text?.match(/^pay\s+(\S+)\s+(\d+(?:\.\d+)?)(?:\s+(ssp|usd))?/i);
    if (payMatch) {
      const merchantCode = payMatch[1].toUpperCase();
      const amount = payMatch[2];
      const currency = (payMatch[3] ?? "SSP").toUpperCase();
      // Testing convenience: since the provider-routing table (router.ts)
      // only has a confirmed prefix for MTN so far, texting "mtn" anywhere
      // in the message forces that rail regardless of the sender's actual
      // number — otherwise numbers outside the known prefixes get an
      // "unknown provider" reply instead of ever reaching a rail. Remove
      // once routing coverage is broader and this is no longer needed to
      // test rails other than a customer's real detected provider.
      const forceRail: RailName | undefined = /mtn/i.test(text ?? "") ? "mtn_momo" : undefined;

      const merchant = await merchantRepository.findByCode(merchantCode);
      if (!merchant) {
        await whatsAppClient.sendText(from, messages.merchantCodeNotFound(merchantCode));
        return;
      }

      await whatsAppClient.sendPayButton(
        from,
        `${amount} ${currency}`,
        `pay:${merchant.code}:${amount}:${currency}:${forceRail ?? ""}`
      );
      return;
    }

    if (/^pay\b/i.test(text ?? "")) {
      // Looked like a pay attempt but didn't match the expected shape —
      // most likely a missing merchant code (old "pay <amount>" format).
      await whatsAppClient.sendText(from, `To pay a merchant, text: pay <merchant code> <amount>`);
      return;
    }

    logger.info({ from, text }, "Received WhatsApp message");
    // Route other free-text messages into whatever conversation/menu logic
    // the bot needs (catalog browsing, help, etc.) — out of scope for this
    // scaffold.
  } catch (err) {
    logger.error({ err }, "Error handling incoming WhatsApp message");
  }
}

async function handleRegisterAgent(whatsappNumber: string, name: string): Promise<void> {
  try {
    const existing = await agentRepository.findByWhatsappNumber(whatsappNumber);
    if (existing) {
      await whatsAppClient.sendText(whatsappNumber, messages.agentAlreadyRegistered(existing.code));
      return;
    }

    if (!name) {
      await whatsAppClient.sendText(whatsappNumber, messages.agentRegistrationUsage());
      return;
    }

    const agent = await agentRepository.register({ name, whatsappNumber });
    await whatsAppClient.sendText(whatsappNumber, messages.agentRegistered(agent.name, agent.code));
  } catch (err) {
    logger.error({ err }, "Failed to register agent");
    await whatsAppClient.sendText(whatsappNumber, `Something went wrong registering you — please try again.`);
  }
}

/**
 * An agent registering a merchant on the merchant's behalf. Restricted to
 * whatsapp numbers that are already registered agents — this is the one
 * place self-serve stops, since letting anyone register arbitrary phone
 * numbers as merchants without the number's owner ever texting the bot
 * themselves is a real integrity gap otherwise. The merchant is still
 * notified directly (see messages.merchantRegisteredByAgent) so they at
 * least know it happened, even without a stronger identity check.
 */
async function handleAgentRegisterMerchant(
  agentWhatsappNumber: string,
  merchantName: string,
  merchantPhoneRaw: string
): Promise<void> {
  try {
    const agent = await agentRepository.findByWhatsappNumber(agentWhatsappNumber);
    if (!agent) {
      await whatsAppClient.sendText(agentWhatsappNumber, messages.agentOnly());
      return;
    }

    const merchantWhatsappNumber = normalizeMsisdn(merchantPhoneRaw);

    const existing = await merchantRepository.findByWhatsappNumber(merchantWhatsappNumber);
    if (existing) {
      await whatsAppClient.sendText(agentWhatsappNumber, messages.merchantAlreadyRegistered(existing.code));
      return;
    }

    const merchant = await merchantRepository.register({
      name: merchantName,
      whatsappNumber: merchantWhatsappNumber,
      agentCode: agent.code,
    });

    // Registration has already succeeded and committed at this point —
    // everything below is just notification. The two sends are
    // deliberately independent (separate try/catch each) so that a
    // transient failure sending one doesn't silently prevent the other,
    // which would otherwise leave the merchant registered but never told,
    // with no record that notification failed.
    try {
      await whatsAppClient.sendText(
        agentWhatsappNumber,
        messages.merchantRegisteredConfirmationToAgent(merchant.name, merchant.code)
      );
    } catch (err) {
      logger.error({ err, merchantCode: merchant.code }, "Registered merchant but failed to notify the agent");
    }

    try {
      await whatsAppClient.sendText(
        merchantWhatsappNumber,
        messages.merchantRegisteredByAgent(merchant.name, merchant.code, agent.name)
      );
    } catch (err) {
      logger.error({ err, merchantCode: merchant.code }, "Registered merchant but failed to notify the merchant");
    }
  } catch (err) {
    logger.error({ err }, "Failed agent-assisted merchant registration");
    await whatsAppClient.sendText(agentWhatsappNumber, `Something went wrong registering that merchant — please try again.`);
  }
}

async function handleRegisterMerchant(whatsappNumber: string, name: string): Promise<void> {
  try {
    const existing = await merchantRepository.findByWhatsappNumber(whatsappNumber);
    if (existing) {
      await whatsAppClient.sendText(whatsappNumber, messages.merchantAlreadyRegistered(existing.code));
      return;
    }

    if (!name) {
      await whatsAppClient.sendText(whatsappNumber, messages.registrationUsage());
      return;
    }

    const merchant = await merchantRepository.register({ name, whatsappNumber });
    await whatsAppClient.sendText(whatsappNumber, messages.merchantRegistered(merchant.name, merchant.code));
  } catch (err) {
    logger.error({ err }, "Failed to register merchant");
    await whatsAppClient.sendText(whatsappNumber, `Something went wrong registering you — please try again.`);
  }
}

async function handlePayButtonTap(
  customerMsisdn: string,
  merchantCode: string,
  amount: number,
  currency: "SSP" | "USD",
  forceRail?: RailName
): Promise<void> {
  try {
    if (!forceRail) {
      resolveRailForMsisdn(customerMsisdn); // fail fast if provider unknown
    }

    const { result } = await transactionService.createAndRequestPayment({
      merchantId: merchantCode,
      customerMsisdn,
      money: { amount, currency },
      forceRail,
    });

    if (result.status === "requested") {
      await whatsAppClient.sendText(customerMsisdn, messages.paymentRequested({ amount, currency }));
    } else {
      await whatsAppClient.sendText(customerMsisdn, messages.paymentFailed());
    }
  } catch (err) {
    if (err instanceof UnknownProviderError) {
      await whatsAppClient.sendText(customerMsisdn, messages.unknownProvider());
      return;
    }
    logger.error({ err }, "Failed to process pay button tap");
    await whatsAppClient.sendText(customerMsisdn, messages.paymentFailed());
  }
}
