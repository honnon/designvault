# Backend handoff: DesignVault + Supabase

## Architecture

The active backend is Supabase Auth, PostgreSQL, and Storage. Next.js route handlers are the application's same-origin API/BFF and use cookie-backed `@supabase/ssr` clients. RLS remains active; the app does not use a service-role key. The older Django proposal and JSON store are not the production architecture.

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

## Verification and remaining work

Current verification: a local full-flow test covered Supabase signup/confirmation/login, profile provisioning, all nine Admin API groups, admin-only authorization, catalog, seller approval and upload, moderation, free entitlement, private signed download, and one-time quota charging. Local schema lint passed; a rollback-only transaction also confirmed `record_download` charges exactly one event. Hosted migration history matches local; read-only metadata confirms 19/19 RLS-enabled public tables, 49 public policies, and 15 Storage policies. `.env.local` remains ignored and is not tracked. Hosted Storage has no objects yet, so delivery of a real hosted file still needs a private upload and entitled member. No payment confirmation or membership purchase is enabled.

Next, verify Admin CRUD and RLS-denied access using the existing admin profile, then upload one preview/source file and test free claim/download with a separate member account. Keep checkout pending-only; do not enable payment confirmation or membership purchases in this project phase.
