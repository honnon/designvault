# Supabase setup and rollout

The selected runtime is **Next.js + Supabase Auth + PostgreSQL + Storage**. The browser calls same-origin Next.js routes. Server handlers use cookie-backed `@supabase/ssr` clients, so row-level security (RLS) applies to the signed-in user. The app does not require a service-role key. No Django service is part of this architecture.

## Deployment state

The linked CLI verified hosted project `designvault` (`utqlxlrmvwetbfihbdhy`) on 2026-12-08. All nine migrations (`202612050001` through `202612080004`) are applied locally and on the hosted project. The latest migrations were applied without seed files, role changes, or table data changes. The initial catalog seed is present in hosted tables.

Read-only hosted verification after the rollout: 19 public tables, RLS enabled on all 19, and 49 public policies. Both Storage buckets exist (`product-previews` public, `product-files` private) with 15 object policies; the scoped Admin/Seller policies, private-file authorization helper, and download-counter trigger are present. Hosted data still contains 16 products, 4 categories, 4 published articles, and 1 profile with the admin role. No order rows or Storage objects exist yet. A local end-to-end test verified private upload, free entitlement, signed download, and one-time quota charging; hosted file delivery still needs a real private object and entitled account. This verification did not expose account email or alter existing rows.

## Migration files

- `202612050001_initial_schema.sql`: 19 core tables and Supabase Auth profile creation/email synchronization.
- `202612050002_security_policies.sql`: RLS, column grants, role/lock/download RPCs, and `product-previews`/`product-files` buckets.
- `202612060001_runtime_integrations.sql`: default membership plans, initial per-profile quotas, transactional pending checkout and coupon validation, free entitlement claim, quota-checked download authorization with monthly reset and active-plan limit sync, product-owned seller Storage policies, exact-path buyer file reads, rating aggregation, and indexes.
- `202612070001_admin_storage_policies.sql`: replaces bucket-wide Admin write policies with product-scoped upload/update/delete policies and limits Seller preview update/delete to products they own. Applied locally and hosted.
- `202612070002_product_download_counts.sql`: keeps each product's Catalog download counter in sync with authorized download events. Applied locally and hosted; it adds a trigger and does not rewrite existing product rows.
- `202612080001_download_accounting_after_storage.sql`: makes download authorization a preflight; it no longer charges quota before Storage can serve the object.
- `202612080002_download_charge_guard.sql`: distinguishes quota configuration errors and rechecks active profile, entitlement, and published status inside the atomic download record operation.
- `202612080003_checkout_pending_without_payment_attempt.sql`: checkout stores a pending order and item snapshots without inserting a payment row or granting entitlements.
- `202612080004_storage_read_policy_security_definer.sql`: authorizes private-file reads through a narrowly granted `SECURITY DEFINER` helper, so Storage policies do not need direct access to product or entitlement tables.
- `supabase/seed.sql`: catalog fixtures. It does not create user accounts or upload product files.
- `database/schema.sql`: legacy standalone PostgreSQL development schema. Do not apply it over the Supabase schema.

## Post-migration setup

1. Keep `supabase/config.toml` linked to the intended project. `supabase/.temp/` is local-only and ignored by Git.
2. Configure Auth URL settings before sending signup/recovery emails:
   - Each worktree needs its own ignored `.env.local`. Copy the two Supabase public variables from `.env.example` into that worktree and restart `next dev`. Do not copy database passwords or secret/service-role keys into frontend variables. Development mock auth is off by default; it can be opted into only with `NEXT_PUBLIC_ENABLE_DEVELOPMENT_MOCK_AUTH=true` when no Supabase variables are present, and the UI labels that mode as local demo. With no Supabase config and mock disabled, login and signup fail closed rather than creating a JSON/mock account.
   - Playwright runs with `DESIGNVAULT_PLAYWRIGHT_MODE=true`, which disables remote Supabase access and keeps auth fixtures under `.data-playwright`; it may use explicit development mock/JSON auth for UI tests. Never remove this isolation flag when running the browser suite against a worktree containing real Supabase credentials.
   - Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin in the deployment environment. Locally, it may be left empty to use the exact origin/port that served signup. If signup is opened on a computer and the email will be confirmed on a phone, configure the computer's LAN origin and allow that URL in Supabase Auth.
   - In Supabase Dashboard → Authentication → URL Configuration, set **Site URL** to the deployed site origin and allow the callback paths used by this app. For local development add `http://localhost:3000/**` and the active dev port (for example `http://localhost:3001/**`). Add the deployed callback pattern `https://your-domain.example/**` (prefer the exact production domain; do not use preview wildcards in production).
   - The current hosted signup flow supports Supabase's default confirmation email: its link returns to `/auth/confirm`, where the browser completes confirmation and stores the session cookie. The project currently uses Supabase's built-in mailer, which does not allow editing the hosted email template on this plan. [`supabase/templates/confirm-signup.html`](supabase/templates/confirm-signup.html) is configured for Supabase local only. If the hosted template or flow is changed later, keep them aligned and test the complete email link before release; pushing Git does not update Dashboard email templates.
   - Supabase's built-in mailer is only for trying Auth: the hosted project can send at most 2 emails per hour across the project and, until custom SMTP is configured, only to addresses belonging to the project's organization team. To test confirmation with a personal Gmail address or avoid the shared low quota, configure a trusted SMTP provider under Authentication → SMTP Settings. The app's 60-second resend timer is only a per-browser anti-spam cooldown; it cannot override a project-level email quota.
   - Update the **Reset Password** template to `<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>`. Do not use the default `{{ .ConfirmationURL }}` for these SSR callback flows.
   - For a no-real-email local test, `supabase/config.toml` enables confirmations and points the local Supabase CLI to the versioned confirmation and recovery templates. Start the local stack with `npx supabase start`, use its local API URL/key for that test run, and inspect messages in Mailpit. This does not change hosted Dashboard settings; the hosted `.env.local` URL still points to the remote project unless you deliberately replace it for the local run.
   - This worktree uses `/api/auth/confirm` with the one-time `token_hash` + `verifyOtp` flow. Keep that callback and the custom template above together; a separate `/auth/callback` implementation that expects `code` must use its matching PKCE email flow and should not be mixed into this setup. The callback sets the Supabase session cookie, then sends signup users to `/login?confirmed=1` (preserving a safe in-app `returnTo`) and password recovery users to `/reset-password`. A localhost link works only while the app is reachable at that same host and port; old emails keep their original port, so use **Gửi lại email xác nhận** after changing ports/configuration.
3. The hosted project already has one Auth user/profile with the admin role. Do not rerun role-promotion SQL unless intentionally changing a role. Existing JSON-store users are not imported automatically.
4. The schema rollout is complete for the current scope; there are no pending migrations. For later schema changes, preview the linked target before applying. Do not run `db reset` on the hosted project. After table or column changes, sign the Supabase CLI into the environment that runs the app (`npx supabase login`) and regenerate types with `npm run db:types`. The generator leaves the current type file untouched if the CLI is unauthenticated or fails.
5. Verify signup/profile creation, role separation, free claims, downloads and admin moderation with separate accounts. Seller draft editing and preview/source upload are available from the Seller product editor; a seller must be approved so the approval RPC creates its linked creator profile.

## Runtime coverage and limits

With `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` configured, runtime paths use Supabase for:

- Auth sessions, profile and quota reads, and name/avatar updates.
- Catalog/content reads; admin product/category/article management.
- Wishlist, orders, coupon validation, free entitlements, download event writes/history and quota.
- Reviews and moderation, seller applications/products/sales, reports, user roles/locks, and private file uploads/downloads. The Seller editor can create/edit drafts and upload supported preview and source formats; it does not publish listings automatically.

Admin endpoints read/write the Supabase tables when configured. Admin API responses identify their data source, and the admin overview/resource pages display a warning if the current worktree falls back to JSON or static seed data. The admin overview surfaces API failures instead of quietly presenting failed database reads as zero counts. `/api/admin/categories` returns all category rows to an authenticated admin, including inactive rows; public `/api/categories` continues to return active categories only.

Without both public environment variables, the app keeps its local JSON/static development fallback. `.data/designvault.json`, local uploaded files, and users are not automatically migrated into Supabase. Do not use the local fallback as production persistence.

Current project scope intentionally stops checkout at a `pending` order and item snapshots. It does not create a payment row, invoke a payment provider, confirm a payment, or grant paid entitlements. Membership tables/plans remain in the schema for future use, but membership purchase/renewal is out of scope. Seller payouts are also out of scope. Free-product claims can be granted directly.

Private files belong in `product-files`. The browser never receives `download_path`; the server checks an active entitlement and quota, confirms Storage can serve the object, and only then records the download and charges quota. Public thumbnails/previews belong in `product-previews`. Seeded `example.invalid` files are placeholders and must be replaced before a real release.

Never commit database passwords or Supabase secret keys. The publishable key can be present in frontend configuration only while RLS remains enabled. See [Supabase SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=app) and [API keys](https://supabase.com/docs/guides/getting-started/api-keys).
