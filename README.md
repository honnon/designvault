# DESIGNVAULT

DESIGNVAULT is a Vietnamese digital design-asset marketplace built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4. This repository is a Next.js application with both the frontend and Next.js API route handlers. It is not a Django project.

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set a long random `DESIGNVAULT_PASSWORD_SALT` and local development credentials in `.env.local` before using the server authentication API. `.env.local` and `.data/` must not be committed.

### Google sign-in

Google sign-in uses Supabase Auth. In Supabase Dashboard, enable Google under **Authentication → Sign In / Providers**, enter the Google OAuth client ID and secret there, and add `http://localhost:3000/api/auth/google/callback` under **Authentication → URL Configuration → Redirect URLs**. In Google Cloud, add the Supabase project's Auth callback URL (shown in the Supabase Google provider settings) to the OAuth client's authorized redirect URIs. The application uses the existing Supabase URL and publishable key in `.env.local`; do not add a Google client secret or Supabase secret key to the application environment. For deployment, allow-list the production HTTPS callback in Supabase. Google Auth accounts and profiles are managed by Supabase; the current app also mirrors member details into the local JSON store because most non-auth business APIs have not yet migrated from JSON.

## Current architecture

- Pages and route handlers: `src/app/`
- Reusable UI: `src/components/`
- Client state: `src/context/`
- Domain types: `src/types/`
- Browser-to-API helpers: `src/data-access/`
- Server authentication, JSON persistence, and private local uploads: `src/server/`
- PostgreSQL schema and development fixtures: `database/`

The browser calls same-origin endpoints such as `/api/products` and `/api/auth/login`. Most API handlers still read or write `.data/designvault.json` through `src/server/store.ts`. Public Catalog, creator, and article GET routes use Supabase when configured and fall back to local seed data otherwise. The older `database/` PostgreSQL schema is not used by the runtime.

## Implemented and limited features

- Catalog, search, categories, product pages, wishlist, cart, orders, seller/admin routes, reviews, coupons, entitlements, and download-quota checks have Next.js API route handlers.
- Authentication uses HTTP-only `dv_session` cookies with the server JSON store. A browser-local mock is also available in development and is not production authentication.
- Public articles are served from Supabase when configured, or static seed data in local fallback mode. Article CMS writes are not implemented yet.
- Payment processing, membership activation, and private file storage are development implementations. Email delivery, payouts, production object storage, and production database persistence are not implemented.

Do not treat the current JSON store, mock payment flow, local file storage, or mock authentication as production infrastructure.

## Database foundation

`DATABASE_PHASE1.md` documents the PostgreSQL schema, development seed, and local setup. The optional `db:setup`, `db:seed`, and `db:verify` scripts use `psql`; they do not migrate the Next.js application from JSON to PostgreSQL.

The selected backend target is Supabase from Next.js. Public Catalog, creator, and article GET routes can read Supabase when configured; other flows still use the JSON-backed API. Versioned migrations, catalog seed data, Auth profile setup, RLS policies, and Storage buckets are in [`supabase/`](supabase/) and documented in [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Apply them to a local Supabase stack and review access policies before using a hosted project.

## Handoff notes

The earlier Django proposal is superseded by the selected Supabase direction. [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md) remains as an inventory of the existing Next.js API behavior; it is not the active backend architecture. See [ARCHITECTURE.md](ARCHITECTURE.md) for the current code map and [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for schema rollout and feature scope.
