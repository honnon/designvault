# Supabase schema and rollout

The Supabase target is **Next.js + Supabase Auth + PostgreSQL + Storage**. For this first migration, the existing same-origin Next.js read endpoints call the Supabase Data API with the publishable key and anonymous RLS policies; this keeps the current UI contract while Catalog/content are switched. Later, the browser can use the Supabase SSR client for authenticated user-owned data. No Django service is part of this selected architecture.

## Schema files

- `supabase/migrations/202612050001_initial_schema.sql` creates the full domain schema from the existing PostgreSQL foundation, uses Supabase Auth profiles, and adds seller applications and violation reports.
- `supabase/migrations/202612050002_security_policies.sql` enables RLS, defines row policies, limits table grants, protects role changes/download quota updates, and creates the two Storage buckets.
- `supabase/seed.sql` copies the current frontend development catalog: 16 products, 4 categories, 6 creator profiles, and 4 articles. It creates no demo users or passwords and does not copy the old public-looking `downloadUrl` values into the private file path.
- `database/schema.sql` remains the legacy standalone PostgreSQL development foundation. Do not apply it on top of the Supabase migrations; it has custom `users`, `sessions`, and password-reset tables that Supabase Auth replaces.

## Rollout order

1. Install/use Supabase CLI with Docker, then run `supabase start` and `supabase db reset` to apply both migrations and the seed locally. Review the schema/policies before linking a hosted project.
2. Add the project URL and publishable key to `.env.local`, then connect categories, public products, creator profiles, and published articles to the UI.
3. Configure the Google provider under Supabase Auth and allow-list `/api/auth/google/callback` in the Supabase Auth redirect URLs. The Next.js Google login route uses Supabase Auth's authorization-code/PKCE flow; Supabase creates the Auth user and profile. Never trust a role supplied in user metadata; grant roles through the guarded admin RPC or a trusted server.
4. Keep orders, payments, entitlements, memberships, reviews, coupons, seller applications, and reports inaccessible except for their explicit owner/staff read or submission policies. Add and review write policies as each later feature is integrated.
5. Issue private product download links only from a trusted server flow after checking entitlement and quota. The private bucket intentionally has no member read policy yet.

Supabase Auth creates a `public.profiles` row on signup. The email is synchronized from Auth and is not publicly readable. The profile role defaults to `member`; only the guarded admin RPC can change it. Self-service profile updates are limited to name and avatar.

For the first administrator, create the account through Supabase Auth, then set that one profile's role to `admin` through the trusted Supabase SQL Editor or a server-only administrative script. After that, use the guarded `admin_set_profile_role` RPC. Never add an admin bootstrap secret to browser code or the repository.

Catalog preview images belong in the public `product-previews` bucket. Paid product files belong in the private `product-files` bucket. Product rows keep a storage path (`download_path`), not a public download URL.

## Important limitations

- These migrations have not yet been applied to a Supabase project. Only the public Catalog/creator/article GET endpoints have code to read from Supabase; the rest of the Next.js API still uses the JSON store.
- Public Catalog/creator/article reads use Supabase when both `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set; without them, the routes fall back to the existing local JSON/static seed so the app still runs locally.
- The SQL seed comes from tracked frontend fixtures, not `.data/designvault.json`; local store changes, accounts, and uploaded files are not migrated automatically.
- Google identity and the Supabase Auth session use Supabase Auth. The Google callback currently mirrors member identity into the local JSON store and starts the app's existing JSON-backed session so current APIs continue to work. Email/password login, profile management, product/category writes, and the Admin/Seller screens still use the JSON store; they are not yet Supabase-backed.
- The current app uses string IDs and camelCase response objects. The database keeps text IDs for catalog/business records and UUIDs for Auth-linked profiles; a frontend data-access adapter must map database `snake_case` to application `camelCase`.
- The UI currently exposes flows beyond Catalog/content. Their tables exist, but those flows are not integrated just because their tables are present.
- Seed media uses the reserved `example.invalid` domain. Replace those paths with uploaded files before deployment.
- The seed mirrors frontend development content; review its copy and image rights before using it as production content. Product download files are intentionally not seeded.

Next.js App Router Auth should use the Supabase SSR cookie integration. Current Supabase documentation recommends `@supabase/ssr` for cookie-based server-rendered sessions; check its version/API when implementing the client because the package is marked beta. See [Supabase Next.js SSR client setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=app).

Never commit database passwords or Supabase secret keys. Use a publishable key in browser configuration only with RLS enabled; keep secret keys server-only. Supabase's current key guide notes that legacy `anon` and `service_role` keys are being deprecated, so use the key names shown in the project's Connect dialog. See [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
