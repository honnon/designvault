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

The cart is held in browser state. At checkout, the client sends product IDs and the server resolves current products and recalculates prices before creating the order. Public product and order responses omit protected download URLs. Authenticated requests currently use the HTTP-only `dv_session` cookie issued by the Next.js auth handlers. Catalog and content GET routes read Supabase only when its project URL and publishable key are configured; otherwise they use local seed/store data.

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

`database/schema.sql`, `seed-dev.sql`, and `verify.sql` define the older standalone PostgreSQL foundation. The `db:*` scripts invoke `psql` against `DATABASE_URL`, but the Next.js runtime does not use that local database. Supabase uses a separate versioned schema under `supabase/`; see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Selected Supabase target (Catalog/content read code ready; project setup pending)

The selected target is Next.js with Supabase Auth, PostgreSQL, and Storage. Public Catalog and article GET routes now use the Supabase Data API when configured, while preserving the existing response shape. The rest of the application still uses its current Next.js API handlers and JSON store; integrate other business flows one at a time.

```mermaid
flowchart LR
  Browser[Browser] --> NextUI[Next.js UI]
  NextUI --> NextAPI[Existing same-origin read routes]
  NextAPI --> SupabaseAPI[Supabase Data API with publishable key]
  SupabaseAPI --> RLS[PostgreSQL + RLS policies]
  NextUI --> Auth[Supabase Auth integration - next phase]
  NextAPI --> Storage[Supabase Storage - later file flows]
```

The full Supabase schema includes the marketplace tables, while the first integration milestone is categories, published products, creator profiles, and published articles. Orders, payments, entitlements, memberships, reviews, coupons, seller workflows, and reports remain later milestones. Private product files stay in a private Storage bucket and must be served only after trusted entitlement and quota checks.

The migration, security, and integration details are in [SUPABASE_SETUP.md](SUPABASE_SETUP.md). [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) is retained only as an inventory of current Next.js API routes, not as the selected architecture.
