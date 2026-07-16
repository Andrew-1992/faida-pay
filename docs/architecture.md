# Architecture

Faida Pay is a WhatsApp-native payment orchestration layer. It does not
implement its own payment rail — it routes each transaction to whichever
mobile money or bank rail the customer's number (or the merchant's
settlement preference) points to.

## Request flow

```
Customer taps "Pay" in WhatsApp
        |
        v
whatsapp/webhook.controller.ts    (parses the button tap)
        |
        v
orchestration/transaction.service.ts   (creates a transaction record)
        |
        v
orchestration/router.ts           (decides which rail to use)
        |
        v
rails/<rail>/....adapter.ts        (calls that rail's request-to-pay API)
        |
        v
Customer approves via USSD/PIN on their phone
        |
        v
Rail calls back  ->  webhooks/rail-webhook.controller.ts
        |
        v
orchestration/transaction.service.ts   (updates status)
        |
        v
whatsapp/client.ts                (sends confirmation message)
```

## Why an adapter interface

`rails/rail.interface.ts` defines the only contract the rest of the
codebase depends on: `isAvailable()`, `requestToPay()`, `parseWebhook()`.
The orchestration layer and the webhook controllers never import a
specific rail's SDK or call its API directly.

This means:
- Adding a new rail (a second bank, a new mobile money entrant) means
  writing one new adapter class and registering it in `rails/index.ts`.
  No other file changes.
- A rail whose API isn't confirmed yet (Zain, Digitel, banks) can exist
  in the codebase as a stub that throws a clear error, without blocking
  the rails that are ready (MTN MoMo).
- Swapping the in-memory transaction store for a real database only
  touches `orchestration/transaction.service.ts`.

## What's stubbed vs. real

| Piece | Status |
|---|---|
| MTN MoMo adapter | Structured against MTN's documented Collections API; untested against a live sandbox |
| Zain M-Gurush adapter | Stub — throws until Zain's actual API contract is confirmed |
| Digitel adapter | Stub, disabled by default — product maturity unconfirmed |
| Bank rail adapter | Stub, disabled by default — per-bank API availability unconfirmed |
| Transaction store | Real Postgres, via `db/repositories/transaction.repository.ts`. Schema in `db/migrations/001_init.sql`. Verified working end to end (create/update/read) |
| WhatsApp client | Real Cloud API calls; needs a phone number ID + access token to run |
| Provider routing (MSISDN prefix -> rail) | Best-effort prefix table — MTN prefix confirmed, others need verification |

## Next steps, roughly in order

1. ~~Get MTN MoMo sandbox credentials and test `MtnMomoAdapter` end to end.~~
   Credentials provisioned; direct API calls confirmed working; adapter
   test script still pending a clean run (see `scripts/test-momo.ts`).
2. ~~Wire up a real Postgres store behind `TransactionService`.~~ Done —
   see `db/repositories/transaction.repository.ts` and
   `db/migrations/001_init.sql`. Verified with `scripts/db-check.ts`.
3. ~~Stand up the WhatsApp Business Cloud API app.~~ Done — webhook
   verified, WABA subscribed, incoming messages confirmed reaching
   `/webhooks/whatsapp`.
4. Once Zain/Digitel/bank API contracts are confirmed, fill in their
   adapters — the interface is already waiting for them.
5. ~~Add merchant onboarding.~~ Done — merchants self-register via
   `register <name>`, get a short code (e.g. `FAI7YP3`), and customers pay
   with `pay <code> <amount>`. See `db/repositories/merchant.repository.ts`.
6. ~~Add a `schema_migrations` tracking table.~~ Still pending — not
   urgent yet since 001–003 are all safe to re-run (every statement uses
   `IF NOT EXISTS`), but add one before writing a migration that isn't
   naturally idempotent.
7. Merchant self-registration (`register merchant <name>`) has no
   verification step — anyone can register any business name against any
   WhatsApp number that texts it in. Agent-assisted registration
   (`register merchant <name> for <phone>`) is restricted to registered
   agents and notifies the merchant directly, but agents themselves are
   also currently self-serve (`register agent <name>`) with no vetting.
   Fine for a closed pilot with known people; needs real verification
   before opening either registration path publicly — especially once
   real settlement/payout exists, since agent attribution likely ties to
   commission payments at that point.
