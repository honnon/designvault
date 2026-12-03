# DESIGNVAULT

DESIGNVAULT is a Vietnamese digital design-asset marketplace built with Next.js 16, React 19, TypeScript, and Tailwind CSS 4. This repository is a Next.js application with both the frontend and Next.js API route handlers. It is not a Django project.

## Run locally

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set a long random `DESIGNVAULT_PASSWORD_SALT` and local development credentials in `.env.local` before using the server authentication API. `.env.local` and `.data/` must not be committed.

## Current architecture

- Pages and route handlers: `src/app/`
- Reusable UI: `src/components/`
- Client state: `src/context/`
- Domain types: `src/types/`
- Browser-to-API helpers: `src/data-access/`
- Server authentication, JSON persistence, and private local uploads: `src/server/`
- PostgreSQL schema and development fixtures: `database/`

The browser calls same-origin endpoints such as `/api/products` and `/api/auth/login`. Most API handlers currently read or write `.data/designvault.json` through `src/server/store.ts`. The PostgreSQL schema is a separate development foundation and is not connected to the running application.

## Implemented and limited features

- Catalog, search, categories, product pages, wishlist, cart, orders, seller/admin routes, reviews, coupons, entitlements, and download-quota checks have Next.js API route handlers.
- Authentication uses HTTP-only `dv_session` cookies with the server JSON store. A browser-local mock is also available in development and is not production authentication.
- Public articles are served from static seed data. The article API does not persist edits; article CMS persistence is not implemented.
- Payment processing, membership activation, and private file storage are development implementations. Email delivery, payouts, production object storage, and production database persistence are not implemented.

Do not treat the current JSON store, mock payment flow, local file storage, or mock authentication as production infrastructure.

## Database foundation

`DATABASE_PHASE1.md` documents the PostgreSQL schema, development seed, and local setup. The optional `db:setup`, `db:seed`, and `db:verify` scripts use `psql`; they do not migrate the Next.js application from JSON to PostgreSQL.

## Handoff notes

Before replacing the Next.js API handlers with a separate backend such as Django, agree on endpoint paths, request/response JSON, status codes, cookie/session behavior, and cross-origin/CSRF settings. Keep the frontend's same-origin `/api/*` contract or update its API base URL and authentication handling deliberately.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the current code map and [DATABASE_PHASE1.md](DATABASE_PHASE1.md) for the database foundation.

For the proposed Django handoff, review [BACKEND_HANDOFF.md](BACKEND_HANDOFF.md). Its target architecture and API details are drafts until both developers agree.
