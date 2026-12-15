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

The browser calls same-origin routes such as `/api/products`, `/api/wishlist`, and `/api/orders`. With Supabase configured, handlers create cookie-aware clients with `@supabase/ssr`, validate users through Supabase Auth, and use row policies/RPCs for scoped reads and writes. Without Supabase configuration they retain `src/server/store.ts` over `.data/designvault.json` for local development.

The cart is held in browser state. In Supabase mode, a database RPC recalculates prices from published products and creates a pending order with item snapshots atomically. Checkout does not create a payment row, invoke a provider, or grant entitlements. Download authorization checks ownership and quota in an RPC, then the server creates a short-lived Storage URL and streams the private file. Public responses omit private file paths.

```mermaid
flowchart LR
  Browser[Browser] --> NextUI[Next.js UI]
  NextUI --> NextAPI[Next.js API route handlers]
  NextAPI --> SupabaseAuth[Supabase Auth]
  NextAPI --> Postgres[PostgreSQL + RLS]
  NextAPI --> Storage[Private Supabase Storage]
  NextAPI -. local fallback .-> JsonStore[.data/designvault.json]
```

## API areas

Route handlers are grouped under `src/app/api/`:

- `auth`: register, login, logout, session lookup, and password-reset token operations
- `products`, `categories`, `creators`, `articles`: public catalog and content reads
- `orders`, `coupons`, `membership`, `entitlements`, `download`, `reviews`, `wishlist`: buyer commerce and account operations
- `seller`: seller products, sales, and development upload validation
- `admin`: administrative product, order, user, review, coupon, membership, report, and seller-application operations

The request and response shapes are defined by route handlers and shared types; there is not yet an OpenAPI specification. Editorial writes are admin-only through the article API.

## Authentication and development adapters

- Supabase mode uses Auth cookies refreshed in root `proxy.ts`; `profiles.role` and `profiles.is_locked` drive authorization. Do not trust user metadata for access roles.
- Existing users in `.data/designvault.json` are not automatically copied into Supabase Auth. They must register or be created in Supabase Auth and have profile roles assigned through a trusted admin process.
- The payment table remains unused until a real provider is integrated. Paid entitlements therefore stay closed.
- Private uploads use `product-files`; public preview assets belong in `product-previews`.

## PostgreSQL foundation

`database/schema.sql`, `seed-dev.sql`, and `verify.sql` define the older standalone PostgreSQL foundation. The `db:*` scripts invoke `psql` against `DATABASE_URL`, but the Next.js runtime does not use that local database. Supabase uses a separate versioned schema under `supabase/`; see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Selected Supabase runtime

The active backend is Next.js with Supabase Auth, PostgreSQL, and Storage. On 2026-12-08, the linked CLI confirmed all nine migrations are applied on local and production. Read-only checks found 19 public tables with RLS enabled on all 19, 49 public policies, and 15 Storage policies. Hosted data currently has one profile with the admin role, 16 products, 4 categories, 4 published articles, no orders, and no uploaded Storage objects.

```mermaid
flowchart LR
  Browser[Browser] --> NextUI[Next.js UI]
  NextUI --> NextAPI[Same-origin API routes]
  NextAPI --> SupabaseAPI[Supabase Data API with publishable key]
  SupabaseAPI --> RLS[PostgreSQL + RLS policies]
  NextAPI --> Auth[Supabase Auth + cookie session]
  NextAPI --> Storage[Private Supabase Storage]
  NextAPI -. local fallback .-> JsonStore[JSON store]
```

Auth/Profile, Catalog/content, Admin, wishlist, pending order creation/read, coupon validation, free entitlements, quota-checked downloads/history, reviews, seller applications/products, reports, and article/category operations have Supabase runtime paths. The latest migrations scope Admin/Seller Storage writes, authorize private-file reads through a limited security-definer helper, update the Catalog download counter, defer quota charging until Storage can serve a private object, and keep checkout to pending orders/item snapshots. The local private-file upload-to-download flow passed end to end. The admin overview surfaces API failures instead of showing false zero counts, and Admin category reads include inactive rows. Payment confirmation, payment provider/webhook, paid entitlement grants, membership purchases, refunds, and seller payouts remain outside the current scope. `npm run db:types` regenerates TypeScript definitions from the linked remote schema.

The migration, security, and integration details are in [SUPABASE_SETUP.md](SUPABASE_SETUP.md). [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) is retained only as an inventory of current Next.js API routes, not as the selected architecture.
