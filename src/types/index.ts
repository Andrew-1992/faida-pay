/**
 * Core domain types shared across rails, orchestration, and WhatsApp layers.
 *
 * Mobile money rails (mtn_momo, zain_mgurush, digitel_money) support
 * request-to-pay — collecting from a customer's phone via USSD/PIN prompt.
 * Bank rails (ecobank, stanbic, equity) don't have a customer-facing
 * mobile-money-style collection flow the same way; they're relevant for
 * merchant settlement/payout instead, once that flow exists. See
 * docs/rails-status.md for what's confirmed vs. assumed for each.
 */
export type RailName =
  | "mtn_momo"
  | "zain_mgurush"
  | "digitel_money"
  | "ecobank"
  | "stanbic"
  | "equity";

export type Currency = "SSP" | "USD";

export type TransactionStatus =
  | "pending"       // created, not yet sent to a rail
  | "requested"     // sent to rail, awaiting customer approval
  | "approved"      // customer approved on their phone / rail confirmed
  | "failed"        // rail rejected or customer declined
  | "expired"       // request timed out
  | "settled";      // funds confirmed moved (webhook received)

export interface Money {
  amount: number; // minor-unit-free decimal, e.g. 1500.00
  currency: Currency;
}

/**
 * A request to collect money from a customer (request-to-pay style),
 * built by the orchestration layer and handed to a rail adapter.
 */
export interface PaymentRequest {
  transactionId: string;      // Faida-generated internal ID
  merchantId: string;
  customerMsisdn: string;     // phone number in international format, e.g. 211920xxxxxx
  money: Money;
  note?: string;
  callbackReference: string;  // opaque reference rails should echo back on webhook
}

export interface PaymentRequestResult {
  rail: RailName;
  rail_reference: string;     // the rail's own transaction/reference ID
  status: Extract<TransactionStatus, "requested" | "failed">;
  raw?: unknown;               // raw rail response, kept for debugging/audit
}

/**
 * Normalized shape every rail adapter's webhook handler must produce,
 * regardless of that rail's native payload format.
 */
export interface RailWebhookEvent {
  rail: RailName;
  rail_reference: string;
  callbackReference?: string;
  status: TransactionStatus;
  money?: Money;
  raw: unknown;
}

export interface Merchant {
  id: string;
  name: string;
  whatsappNumber: string;
  defaultSettlementRail?: RailName;
}
