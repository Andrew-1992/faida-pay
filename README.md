# Faida Pay

A WhatsApp-native, multi-rail payment orchestration layer for South
Sudanese merchants and consumers — built by Faida Technologies Limited.

Faida Pay does not implement its own payment rail. It's the layer that
sits behind a WhatsApp bot and routes each transaction to whichever
mobile money or bank rail is actually reachable for that customer —
MTN MoMo today, with Zain M-Gurush, Digitel, and bank settlement rails
slotted in as their APIs are confirmed.

See `docs/architecture.md` for the full request flow and design
rationale, and `docs/rails-status.md` for what's actually confirmed vs.
assumed for each rail.

## Project structure

```
faida-pay/
├── src/
│   ├── index.ts                  # Express app entry point
│   ├── config/                   # Environment variable loading
│   ├── types/                    # Shared domain types
│   ├── utils/                    # Logger, shared error classes
│   ├── routes/                   # Route definitions
│   ├── whatsapp/                 # WhatsApp Business Cloud API client + webhook
│   ├── orchestration/            # Rail routing + transaction lifecycle
│   ├── rails/                    # One adapter per payment rail
│   │   ├── rail.interface.ts     # Contract every rail implements
│   │   ├── mtn-momo/             # confirmed working
│   │   ├── zain-mgurush/         # stub
│   │   ├── ecobank/              # stub
│   │   ├── stanbic/              # stub
│   │   ├── equity/               # stub
│   │   └── afriland/             # stub
│   ├── webhooks/                 # Inbound rail callback handling
│   └── db/models/                # Data model placeholders (schema, no ORM yet)
├── tests/
│   ├── unit/
│   └── integration/
├── docs/
│   ├── architecture.md
│   └── rails-status.md
├── .env.example
└── package.json
```

## Getting started

```bash
npm install
cp .env.example .env    # fill in credentials as they become available
npm run dev             # starts the dev server with auto-reload
```

Run tests:

```bash
npm test
```

Build for production:

```bash
npm run build
npm start
```

## What's real vs. scaffolded right now

- **MTN MoMo adapter** is structured against MTN's documented Collections
  API (token exchange, request-to-pay, webhook parsing) but hasn't been
  run against a live sandbox yet.
- **Zain M-Gurush, Digitel, and bank adapters** are intentional stubs —
  they throw a clear error until each provider's real API contract is
  confirmed. They exist so the orchestration layer already has a slot to
  route into; see `docs/rails-status.md` for outreach status.
- **Transaction storage** is an in-memory `Map` for now. The schema it
  should map to is documented in `src/db/models/`.
- **WhatsApp integration** makes real Cloud API calls but needs a Meta
  developer app, phone number ID, and access token to actually send
  messages.

## Adding a new rail

1. Create `src/rails/<rail-name>/<rail-name>.adapter.ts` implementing
   `RailAdapter` from `src/rails/rail.interface.ts`.
2. Register it in `src/rails/index.ts`.
3. Add its config block to `src/config/index.ts` and `.env.example`.
4. Add a webhook route in `src/routes/index.ts` using
   `handleRailWebhook("<rail-name>")`.

Nothing in `orchestration/` or `whatsapp/` needs to change.
