import { Money } from "../types";

export function formatMoney(money: Money): string {
  return `${money.amount.toLocaleString()} ${money.currency}`;
}

export const messages = {
  paymentRequested: (money: Money) =>
    `We've sent a payment request for ${formatMoney(money)} to your phone. Approve it there to complete the payment.`,

  paymentSettled: (money: Money) =>
    `Payment of ${formatMoney(money)} received. Thank you!`,

  paymentFailed: () =>
    `That payment didn't go through. You can try again, or reply "help" if you'd like assistance.`,

  unknownProvider: () =>
    `We couldn't tell which mobile money provider your number uses. Could you tell us: MTN, Zain, or Digitel?`,

  merchantRegistered: (name: string, code: string) =>
    `You're registered as "${name}". Your merchant code is ${code} — share it with customers so they can pay you. They'll text: pay ${code} <amount>`,

  merchantRegisteredByAgent: (merchantName: string, code: string, agentName: string) =>
    `${agentName} registered you as "${merchantName}" on Faida Pay. Your merchant code is ${code} — share it with customers so they can pay you. If you didn't expect this, reply "help".`,

  merchantAlreadyRegistered: (code: string) =>
    `This WhatsApp number is already registered as a merchant with code ${code}.`,

  merchantCodeNotFound: (code: string) =>
    `We couldn't find a merchant with code ${code}. Double-check the code with the merchant and try again.`,

  registrationUsage: () =>
    `To register as a merchant, text: register merchant <business name>`,

  agentRegistered: (name: string, code: string) =>
    `You're registered as an agent: "${name}". Your agent code is ${code}. To register a merchant, text: register merchant <business name> for <their phone number>`,

  agentAlreadyRegistered: (code: string) =>
    `This WhatsApp number is already registered as an agent with code ${code}.`,

  agentOnly: () =>
    `Only registered agents can do that. To register as an agent, text: register agent <your name>`,

  agentRegistrationUsage: () =>
    `To register as an agent, text: register agent <your name>`,

  merchantRegisteredConfirmationToAgent: (merchantName: string, code: string) =>
    `Registered "${merchantName}" — merchant code ${code}. They've been notified on WhatsApp.`,
};
