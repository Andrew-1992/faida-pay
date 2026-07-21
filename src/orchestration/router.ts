import { RailName } from "../types";
import { UnknownProviderError } from "../utils/errors";

/**
 * Maps a South Sudanese MSISDN to the mobile money rail that customer's
 * network operator uses. Prefixes below are best-effort and should be
 * verified against each operator's current numbering plan before relying
 * on this in production — operators occasionally add new ranges.
 *
 * Confirmed: MTN South Sudan uses +211 92 (per MTN MoMo integration docs).
 * Zain prefix below is provisional — verify directly.
 *
 * Bank rails (ecobank, stanbic, equity, afriland) are deliberately not
 * listed here — they're merchant-side settlement rails, not something a
 * customer's phone number routes to automatically. They're selected
 * explicitly via forceRail, not customer MSISDN.
 */
const PREFIX_TO_RAIL: Array<{ prefix: string; rail: RailName }> = [
  { prefix: "21192", rail: "mtn_momo" },   // MTN South Sudan — confirmed
  { prefix: "21191", rail: "zain_mgurush" }, // Zain South Sudan — verify
];

/**
 * Normalizes a phone number to digits only, e.g. "+211 920 123 456" -> "211920123456".
 */
export function normalizeMsisdn(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

/**
 * Determine which mobile money rail a customer's phone number belongs to.
 * Throws UnknownProviderError if no known prefix matches — callers should
 * fall back to asking the customer to choose a rail explicitly rather than
 * guessing.
 */
export function resolveRailForMsisdn(msisdn: string): RailName {
  const normalized = normalizeMsisdn(msisdn);
  const match = PREFIX_TO_RAIL.find((entry) => normalized.startsWith(entry.prefix));
  if (!match) {
    throw new UnknownProviderError(msisdn);
  }
  return match.rail;
}
