# DESIGNVAULT architecture

## Application boundary

This repository is a Next.js 16 App Router application using React 19, TypeScript, and Tailwind CSS 4. It contains the browser UI and a set of Next.js API route handlers under `src/app/api/`. There is no Django project in this checkout.

## Source map

```text
src/
  app/                 Pages, layouts, loading/error states, and API route handlers
    api/               Same-origin HTTP endpoints consumed by the frontend
  components/          Reusable page and interaction components
  constants/           UI strings and commerce constants
  context/             Auth, cart, wishlist, toast, and currency state
  data/                Seeded catalog, articles, testimonials, and other display data
  data-access/         Catalog/domain access and browser HTTP helpers
  server/              Session/auth helpers, JSON store, and private upload storage
  services/            Auth adapters, payment abstraction, and browser-side services
  types/               Shared domain and API-facing TypeScript types
database/              PostgreSQL schema, development seed, and verification SQL
scripts/               Database setup and HTTP smoke-check utilities
e2e/                   Playwright browser scenarios
```

## Request and persistence flow

The browser calls same-origin routes such as `/api/products`, `/api/wishlist`, and `/api/orders`. Route handlers validate the request, apply server-side authorization where required, and call `src/server/store.ts` or `src/data-access/catalog.ts`. The current store reads and writes `.data/designvault.json`; it is a local development persistence adapter, not a relational database or a production multi-instance store.

The cart is held in browser state. At checkout, the client sends product IDs and the server resolves current products and recalculates prices before creating the order. Public product and order responses omit protected download URLs. Authenticated requests use the HTTP-only `dv_session` cookie issued by the Next.js auth handlers.

```mermaid
flowchart LR
  Browser[Browser] --> NextUI[Next.js UI]
  NextUI --> NextAPI[Next.js API route handlers]
  NextAPI --> JsonStore[.data/designvault.json]
  NextAPI --> LocalFiles[.data/private uploads]
```

## API areas

Route handlers are grouped under `src/app/api/`:

- `auth`: register, login, logout, session lookup, and password-reset token operations
- `products`, `categories`, `creators`, `articles`: public catalog and content reads
- `orders`, `coupons`, `membership`, `entitlements`, `download`, `reviews`, `wishlist`: buyer commerce and account operations
- `seller`: seller products, sales, and development upload validation
- `admin`: administrative product, order, user, review, coupon, membership, report, and seller-application operations

The exact request and response shapes are defined by the route handlers and shared types; there is not yet a separate OpenAPI specification. The articles API reads seeded content; its write endpoint returns `501`, so editorial CMS persistence is not implemented.

## Authentication and development adapters

- Server auth stores password hashes and session records in the JSON store. The raw session token is returned only in an HTTP-only cookie.
- A browser-local mock auth adapter is available only in development. It is for UI development and does not authorize protected server data.
- The payment provider currently used by checkout is a mock. The payment abstractions are not a live Stripe or local payment integration.
- Uploads are validated and stored under `.data/private`; production file delivery requires private object storage and an authorization-aware download mechanism.
- Password-reset tokens can be generated and consumed, but email delivery is not implemented.

## PostgreSQL foundation

`database/schema.sql`, `seed-dev.sql`, and `verify.sql` define a relational development foundation. `npm run db:setup`, `npm run db:seed`, and `npm run db:verify` invoke `psql` against the configured local `DATABASE_URL`. The Next.js runtime does not load that database URL or use PostgreSQL; its API routes still use the JSON store. See [DATABASE_PHASE1.md](DATABASE_PHASE1.md) for setup details and schema decisions.

## Replacing the API with Django

If a separate Django service will own the backend, agree with the frontend owner on:

1. Endpoint paths, methods, query parameters, JSON request/response schemas, and error status codes.
2. Whether Django will sit behind the same origin at `/api/*` or use another origin.
3. Session-cookie attributes and login/logout/session-restore behavior; for a separate origin, configure credentials, CORS, and CSRF together.
4. Mapping between the existing TypeScript models and the PostgreSQL schema, including price units, product status, order snapshots, entitlements, and quota rules.
5. Which existing Next.js route handlers will be removed, retained as a proxy, or continue to own frontend-specific server work.

Do not assume the SQL seed has migrated application data or that the current endpoint behavior is already a stable external contract.

## Proposed handoff target (not implemented)

The current recommendation is to make Django the sole owner of application data and business rules while keeping Next.js for the UI. Preserve the browser's same-origin `/api/*` calls through a thin Next.js proxy or a deployment reverse proxy. If the team chooses direct browser-to-Django calls instead, update the API base URL and settle CORS/CSRF/cookie policy before integration.

```mermaid
flowchart LR
  Browser[Browser] --> NextUI[Next.js UI]
  NextUI --> SameOrigin[Same-origin /api/*]
  SameOrigin --> Proxy[Thin proxy or gateway]
  Proxy --> Django[Django API and business rules]
  Django --> Postgres[(PostgreSQL)]
  Django --> PrivateStorage[Private object storage]
  Django --> Payment[Payment provider]
```

Endpoint inventory, example payloads, database mapping, and unresolved decisions are in [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md). This target is a proposal until the backend owner confirms it.
