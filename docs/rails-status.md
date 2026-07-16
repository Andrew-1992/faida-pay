# Rail integration status

Tracks what's actually confirmed vs. assumed for each payment rail. Update
this as outreach responses come in — treat it as the source of truth for
whether an adapter should be enabled.

## MTN MoMo

- **Status:** ✅ Confirmed working. Sandbox credentials provisioned and a
  real request-to-pay call has succeeded end to end (verified against the
  live sandbox, not just typechecked).
- **Confirmed:** MSISDN prefix `+211 92`. Sandbox only accepts `EUR` as a
  test currency regardless of the real target currency — see the
  sandbox-currency substitution in `MtnMomoAdapter.requestToPay`.
- **Known issue:** MTN's sandbox has shown intermittent `500` errors on
  its own token endpoint — transient, not specific to this integration.

## Zain M-Gurush

- **Status:** Live consumer mobile money product with cross-border
  remittance (Kenya, Uganda). No public developer API documentation found.
- **Next step:** Awaiting response to outreach email. Do not build real
  HTTP calls into `ZainMgurushAdapter` until the contract is confirmed.

## Digitel

- **Status:** Ambiguous. Digitel publicly describes offering "Mobile
  Financial Services" and pledged (alongside MTN, August 2025) to expand
  mobile money — but a separate industry profile describes mobile money as
  still part of Digitel's long-term plan rather than a live product.
- **Next step:** Awaiting response to outreach email. Keep disabled until
  it's clear whether there's a live wallet to integrate against at all.

## Ecobank

- **Status:** Ecobank Group runs a pan-African digital/mobile banking
  platform with a group-level developer program. Local provisioning for
  the South Sudan subsidiary specifically is unconfirmed.
- **Role:** Merchant-side settlement, not consumer-facing request-to-pay.
- **Next step:** Awaiting response to outreach email.

## Stanbic Bank

- **Status:** Confirmed physical presence in Juba (part of Standard Bank
  Group). Standard Bank Group runs a group-wide API Marketplace
  (developer.standardbank.com/APIMarketplace) covering payments products.
  Local provisioning for the South Sudan branch specifically is
  unconfirmed.
- **Role:** Merchant-side settlement, same as the other bank rails.
- **Next step:** No outreach sent yet — unlike Equity/Ecobank, Stanbic
  wasn't part of the original outreach round. Worth a similar email.

## Equity Bank

- **Status:** Equity Bank South Sudan operates under Equity Group's Eazzy
  digital banking suite (EazzyAPI, EazzyBiz, Eazzy Remittance). Local
  provisioning for the South Sudan subsidiary specifically is unconfirmed.
- **Role:** Merchant-side settlement, same as the other bank rails.
- **Next step:** Awaiting response to outreach email.

## Updating this file

When a response comes back:
1. Update the relevant section above with what was actually confirmed.
2. If an API is confirmed and documented, implement the real adapter
   (replace the stub's `throw` with actual HTTP calls, following the
   `MtnMomoAdapter` as a template).
3. Flip the corresponding `_ENABLED` flag in `.env`.
