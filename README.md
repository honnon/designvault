# DESIGNVAULT

DESIGNVAULT is a Vietnamese digital design-asset marketplace built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4. This repository is a Next.js application with both the frontend and Next.js API route handlers. It is not a Django project.

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

For Supabase mode, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The local JSON fallback also needs a random `DESIGNVAULT_PASSWORD_SALT` and development credentials. `.env.local` and `.data/` must not be committed.

### Google sign-in

Google sign-in uses Supabase Auth and the same `public.profiles` roles as email sign-in. In Supabase Dashboard, enable Google under **Authentication → Sign In / Providers** and add the site's `/api/auth/google/callback` URL under **Authentication → URL Configuration → Redirect URLs**. Email confirmation and password recovery also need the site's `/api/auth/confirm` and `/reset-password` URLs. In Google Cloud, authorize the Supabase Auth callback URL shown in the Supabase Google provider settings. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin on Vercel. Keep the Google client secret in Supabase; the Next.js app only needs the Supabase project URL and publishable key. See [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for the full callback setup.

## Current architecture

- Pages and route handlers: `src/app/`
- Reusable UI: `src/components/`
- Client state: `src/context/`
- Domain types: `src/types/`
- Browser-to-API helpers: `src/data-access/`
- Server authentication, JSON persistence, and private local uploads: `src/server/`
- PostgreSQL schema and development fixtures: `database/`

The browser calls same-origin endpoints such as `/api/products` and `/api/auth/login`. With Supabase credentials configured, Auth/Profile and the buyer, seller, admin, Catalog, content, and Storage APIs use the cookie-backed Supabase session and RLS. Without Supabase credentials, local development retains `.data/designvault.json` as a fallback. The older `database/` PostgreSQL schema is not used by the hosted runtime.

For Supabase email confirmation and mobile callback setup, see [AUTH_EMAIL_SETUP_VI.md](AUTH_EMAIL_SETUP_VI.md).

## Implemented and limited features

- Catalog, search, categories, product pages, wishlist, cart, orders, seller/admin routes, reviews, coupons, entitlements, and download-quota checks have Next.js API route handlers.
- Authentication uses Supabase Auth through `@supabase/ssr`; role and lock state come from `public.profiles`, never client metadata. A browser-local mock remains only when Supabase is not configured.
- Orders, coupon application, entitlements, quota-checked downloads, reviews, seller applications/products, reports, and admin operations have Supabase-backed routes. Admin pages show the active data source and warn when a worktree is using local JSON/static fallback; the Admin overview also reports API/database failures rather than presenting missing responses as zero counts.
- Checkout intentionally records a pending order and item snapshots only. It does not create payment rows or grant paid entitlements. Membership tables/plans remain in the schema for future use, but membership purchases and seller payouts are deferred.

Do not treat the current JSON store, unused payment-provider stubs, local file storage, or mock authentication as production infrastructure.

## Database foundation

`DATABASE_PHASE1.md` documents the PostgreSQL schema, development seed, and local setup. The optional `db:setup`, `db:seed`, and `db:verify` scripts use `psql`; they do not migrate the Next.js application from JSON to PostgreSQL.

The active backend is Supabase from Next.js. All nine migrations are applied to the linked hosted project and local Supabase stack. Read-only verification confirmed 19 tables with RLS enabled, 49 public policies, 15 Storage policies, and the download-count trigger. Download quota is recorded only after Storage confirms the private file is available. Checkout creates pending orders/item snapshots without creating payment rows or granting entitlements. Hosted data currently includes one admin profile and the seeded catalog; it has no orders or uploaded product files yet. A local end-to-end check passed for private upload, free claim, and download. See [`supabase/`](supabase/) and [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for the current schema and rollout state.

## Handoff notes

The earlier Django proposal is superseded by the selected Supabase direction. [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) remains as an inventory of the existing Next.js API behavior; it is not the active backend architecture. See [ARCHITECTURE.md](ARCHITECTURE.md) for the current code map and [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for schema rollout and feature scope.
