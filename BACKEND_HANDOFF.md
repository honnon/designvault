# Backend handoff: DesignVault + Supabase

## Architecture

The active backend is Supabase Auth, PostgreSQL, and Storage. Next.js route handlers are the application's same-origin API/BFF and use cookie-backed `@supabase/ssr` clients. RLS remains active; the app does not use a service-role key. The older Django proposal and JSON store are not the production architecture.

## Executive handoff

**The frontend is connected to Supabase through the Next.js API routes in this repository.** Those route handlers currently are the backend/BFF for the web app. A separate Django/API backend has not been built or connected. The database schema is applied and the core scoped flows have runtime implementations, but “connected” does not mean every flow has been exercised with real hosted transaction data.

The backend teammate should first run and review this existing implementation, then continue the specific hosted-data and deployment checks below. They should not start a parallel API/database design before agreeing to replace the current Next.js API contract.

| State | What it means |
|---|---|
| **Implemented and locally exercised** | Auth/Profile, Catalog/content, Admin API groups, seller application/approval and product editing, pending orders, coupons, wishlist, reviews/reports, free entitlements, and private-file download/quota paths have Supabase runtime code. The local full-flow test exercised signup/confirmation, admin-only access, seller upload/moderation, free claim, and private download. |
| **Schema applied; hosted data still sparse** | Nine migrations are on the linked Supabase project. Hosted checks show 19/19 public tables with RLS, 49 public policies, and 15 Storage policies. Hosted catalog seed is present; hosted orders and Storage objects are currently absent. |
| **Needs hosted acceptance check** | Sign in with separate admin/member/seller accounts; exercise Admin CRUD and RLS denial; upload a real private source file; grant a free entitlement; verify hosted signed download and quota accounting. Local tests do not prove hosted Storage delivery. |
| **Deferred by product decision** | Payment collection/confirmation/webhooks/refunds, paid entitlements, membership purchase/renewal, and seller payouts. Checkout creates a pending order and item snapshots only. Do not implement these in this handoff phase. |

The 19-table schema includes future-facing `payments`, `membership_plans`, and `memberships` tables. Their existence does not mean those purchase flows are implemented. JSON persistence remains a local fallback and is not synchronized with Supabase.

### Recommended work order for the backend teammate

1. **Pull and run this branch.** Use `codex/github-publish` (or the PR branch), install dependencies, create a private `.env.local` from `.env.example`, and configure only the Supabase URL/publishable key for browser-facing app settings. Keep passwords and secret/service-role keys out of Git and frontend variables.
2. **Confirm schema state safely.** Run `npx supabase migration list` and `npx supabase db push --dry-run --remote`. The expected result is nine migrations applied and no pending migrations. Never run `db reset` on the hosted project. Do not push a new migration without reviewing its SQL and dry-run.
3. **Verify role boundaries and Admin CRUD.** Use separate admin and member accounts. Confirm all `/api/admin/*` resources use Supabase in configured mode and member requests receive 403. Confirm failures are surfaced instead of displayed as empty/zero data.
4. **Verify seller and file delivery on hosted.** Approve a test seller, create a test product, upload one public preview and one private source object, publish the test product, grant a free entitlement to a separate member, download it, and verify quota/history changes once. Remove only test fixtures afterward if cleanup is needed.
5. **Check deployment Auth settings.** Set the production site URL and exact callback allow-list in Supabase Auth. Configure SMTP before relying on email confirmation/reset outside the built-in low-quota mailer. Dashboard templates are documented in `SUPABASE_SETUP.md`; Git cannot apply those Dashboard settings.
6. **Report findings before changing architecture.** If the team wants Django or another separate backend, first agree whether it replaces the Next.js route handlers or sits behind them, then document the API contract and migrate one route group at a time.

### Backend acceptance checklist

- [ ] A clean checkout of this branch builds with the documented environment setup.
- [ ] Supabase signup, email confirmation, login, logout, profile update, and recovery work with the configured callback URLs.
- [ ] A member cannot call Admin APIs; an admin can manage users/locks, categories, products, orders, reviews, coupons, reports, and seller applications.
- [ ] Seller application approval promotes the same account and enables only that seller’s product and file operations.
- [ ] Public Catalog/content reads expose no private download paths.
- [ ] Checkout creates a `pending` order with server-calculated prices and item snapshots; it creates no payment row and grants no paid entitlement.
- [ ] A free claim permits only the entitled user to download the exact private object; quota and history update once, only after Storage serves the file.
- [ ] No service-role secret is shipped to the browser, and RLS stays enabled for all 19 public tables.
- [ ] Payment, membership purchase, refunds, and payouts remain disabled until separately approved.

## Runtime integration status

| Area | Supabase runtime | Notes |
|---|---|---|
| Auth and profiles | Connected | Sign in/up, confirmation/recovery callbacks, current profile, name/avatar updates. Hosted project currently has one Auth user/profile with the admin role; JSON users are not migrated. |
| Catalog and editorial | Connected | Public reads and admin category/product/article management. Admin category reads include inactive categories; public reads remain active-only. |
| Admin | Connected | Profile role/lock RPCs, orders, product/review/report/seller-application moderation, coupons and database-backed catalog management. Admin overview now reports failed API reads rather than showing false zero counts. |
| Storage | Connected and policy-hardened | Seller product editor uploads public previews and private source files through Supabase Storage; downloads use signed URLs behind entitlement/quota checks. Hosted buckets currently contain no objects. |
| Wishlist and reviews | Connected | RLS-backed; reviews require active entitlement and moderation. |
| Orders and coupons | Connected to pending checkout | Server re-reads prices and atomically creates a pending order with item snapshots. Buyer and admin views show the pending state; no payment row/provider is created. Payment confirmation and paid entitlement grants are out of scope. Coupon usage is not consumed while an order is pending. |
| Free entitlements and downloads | Connected | Free claim RPC, entitlement checks, monthly quota reset/plan limit sync, download event writes and last-50 download history. |
| Seller | Connected | Applications, seller role approval, own products, draft editing, preview/source uploads and paid/completed line-item sales. Payouts remain disabled. |
| Reports | Connected | User submission and admin resolution. |
| Payment confirmation, membership purchase, payout | Deferred by project scope | No payment confirmation/provider/webhook is being built now. Checkout remains pending only. Membership tables/plans stay available for later, but purchases are disabled; seller payouts are also deferred. |

The local `.data/` implementation remains a development fallback only when Supabase URL/publishable key are absent. It is not synchronized with Supabase.

## Database and rollout state

The linked Supabase CLI verified project `designvault` (`utqlxlrmvwetbfihbdhy`) on 2026-12-08. All nine migrations (`202612050001` through `202612080004`) are applied locally and on production. The latest migrations ran without seed files, role changes, or table data changes.

A read-only metadata check after rollout found 16 products (all published), 4 categories and 4 published articles. All 19 public tables have RLS enabled (49 public policies). The two Storage buckets have 15 object policies, including the scoped Admin/Seller policies and authorized private-file read helper; the download-counter trigger exists. Hosted data has one Auth user/profile with the admin role, but no orders or Storage objects yet. Product downloads against the hosted project still need an uploaded file and an entitled account.

`supabase/migrations/202612060001_runtime_integrations.sql` has been applied. It inserted membership-plan defaults only where absent, created missing profile quota rows without overwriting existing ones, and added RPCs for pending checkout/cancel, coupon validation, free claims, quota-checked downloads with monthly reset and active-plan limit sync, seller application approval, product-owned seller Storage policies, exact-path buyer file reads, review-stat refresh and indexes.

`supabase/migrations/202612070001_admin_storage_policies.sql` replaces baseline bucket-wide Admin upload/update/delete policies with policies scoped to an existing product ID and tightens Seller preview update/delete ownership checks. `202612070002_product_download_counts.sql` increments the Catalog counter from authorized download events. `202612080001_download_accounting_after_storage.sql` defers quota/history writes until Storage serves an object, `202612080002_download_charge_guard.sql` rechecks access inside the recording transaction, and `202612080003_checkout_pending_without_payment_attempt.sql` keeps checkout from creating payment rows. `202612080004_storage_read_policy_security_definer.sql` fixes private-file reads by having Storage call a narrowly granted helper instead of querying protected app tables directly. These migrations are applied locally and hosted; they add no rows or seed data.

The hosted migration list matches all nine local migration versions. Read-only checks confirmed 19/19 RLS-enabled public tables, 49 public policies, 15 Storage policies, and the download trigger. Checkout creates pending orders/item snapshots only; payment attempts/confirmation and membership purchase remain deliberately outside the current scope.

## Auth and admin bootstrap

The current hosted project already has one Auth user/profile with the `admin` role. For a fresh project, create/invite the intended admin through Supabase Auth. The database trigger creates a normal `member` profile; it does not grant admin automatically. After verifying the intended account, promote only that profile in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where lower(email) = lower('admin@example.com');
```

Verify exactly one row changed. Never put a service-role key, database password, or real password in Git or chat. The app can run with the public URL and publishable key while RLS is enabled.

## RLS and storage

The baseline migration enables RLS on all 19 application tables and defines public catalog reads, self-owned records, admin policies, and column-level profile/product grants. The runtime migration adds policies/helpers for active (unlocked) users, seller-owned listings/orders, seller uploads tied to products they own, and buyers with active entitlements who may read only the exact private path configured on a published product. The hardened Storage migration replaces broad bucket-wide Admin writes and tightens Seller preview writes to product ownership. `product-previews` is public; `product-files` is private. Downloads must go through the server authorization RPC and short-lived signed URLs. Current hosted policy names were verified after applying the migration.

## Current API areas

- Auth: `/api/auth/login`, `/register`, `/logout`, `/me`, `/profile`, `/forgot-password`, `/reset-password`, `/confirm`
- Catalog/content: `/api/products`, `/categories`, `/articles`
- Buyer: `/api/wishlist`, `/orders`, `/coupons/validate`, `/entitlements`, `/membership`, `/reviews`, `/download/{productId}`
- Seller: `/api/seller/application` (`GET` own latest request, `POST` submit), `/api/seller/products`, `/api/seller/sales`, `/api/seller/uploads`; admins review applications through `GET/PATCH /api/admin/seller-applications`. The application flow uses the signed-in member's existing account and the existing `seller_applications` table.
- Admin: `/api/admin/users`, `/categories`, `/orders`, `/products`, `/reviews`, `/coupons`, `/membership`, `/reports`, `/seller-applications`

Route handlers and RLS are both part of the authorization boundary. Do not add direct browser writes or service-role bypasses to make a failing policy appear to work.

## Verification record and remaining hosted checks

Current verification: a local full-flow test covered Supabase signup/confirmation/login, profile provisioning, all nine Admin API groups, admin-only authorization, catalog, seller approval and upload, moderation, free entitlement, private signed download, and one-time quota charging. Local schema lint passed; a rollback-only transaction also confirmed `record_download` charges exactly one event. Hosted migration history matches local; read-only metadata confirms 19/19 RLS-enabled public tables, 49 public policies, and 15 Storage policies. `.env.local` remains ignored and is not tracked. Hosted Storage has no objects yet, so delivery of a real hosted file still needs a private upload and entitled member. No payment confirmation or membership purchase is enabled.

The code-side verification is complete for the current scope. The remaining work is hosted acceptance with controlled test accounts and an uploaded test object, because the hosted project currently has no Storage objects or order rows. Run that checklist above before calling hosted file delivery accepted. No additional schema migration is currently pending. Keep checkout pending-only; do not enable payment confirmation or membership purchases in this project phase.
