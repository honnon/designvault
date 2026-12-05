# DESIGNVAULT relational database foundation

> This file documents the original standalone PostgreSQL foundation. The selected Supabase schema replaces its custom user/session/password-reset tables with Supabase Auth and lives under [`supabase/`](supabase/). Do not apply both schemas to the same database.

Phase 1 defines a PostgreSQL relational model and a local-only seed. It does **not** connect the application to PostgreSQL: API routes and `src/server/store.ts` continue to use `.data/designvault.json`. Do not import production data into this development database.

## ERD

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o| CREATOR_PROFILES : "may own"
    USERS ||--o{ PRODUCTS : sells
    CATEGORIES o|--o{ CATEGORIES : parent
    CATEGORIES ||--o{ PRODUCTS : classifies
    CREATOR_PROFILES ||--o{ PRODUCTS : creates
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : snapshots
    USERS ||--o{ ORDER_ITEMS : sells
    ORDERS ||--o{ PAYMENTS : "mock or future provider"
    USERS ||--o{ ENTITLEMENTS : receives
    PRODUCTS ||--o{ ENTITLEMENTS : unlocks
    ORDERS o|--o{ ENTITLEMENTS : grants
    ENTITLEMENTS ||--o{ DOWNLOADS : authorizes
    USERS ||--o| DOWNLOAD_QUOTAS : "one current quota"
    USERS ||--o{ MEMBERSHIPS : holds
    MEMBERSHIP_PLANS ||--o{ MEMBERSHIPS : defines
    USERS ||--o{ WISHLIST_ITEMS : saves
    PRODUCTS ||--o{ WISHLIST_ITEMS : "is saved"
    USERS ||--o{ REVIEWS : writes
    PRODUCTS ||--o{ REVIEWS : receives
    USERS ||--o{ COUPON_USERS : "may redeem"
    COUPONS ||--o{ COUPON_USERS : restricts
    COUPONS o|--o{ ORDERS : discounts
    USERS ||--o{ PASSWORD_RESET_TOKENS : requests
    USERS o|--o{ ARTICLES : authors
```

The diagram omits columns for readability. The SQL schema is the authoritative source for column types and constraints.

## Entities and relationships

| Entity | Purpose and key relationships |
| --- | --- |
| `users` | Account identity, unique case-insensitive email, password hash, role and timestamps. |
| `sessions` | Per-user, unique SHA-256 token hash and required expiry; the web layer must put the raw token only in an HTTP-only cookie. |
| `products` | Catalog, VND/USD prices, original prices, metadata, media references, status and timestamps; requires a category and creator profile; seller is an optional user. |
| `categories` | Hierarchical self-reference, unique case-insensitive slug and sort order. |
| `creator_profiles` | Independent creator identity; optional unique link to a user account. |
| `orders` | Buyer, currency, both-currency totals, optional coupon, status and payment status. Historical rows are retained. |
| `order_items` | Normalized order lines with product/seller links and title, thumbnail, unit price, license and download-URL snapshots. One row per product per order. |
| `payments` | One or more provider attempts per order; provider defaults to `development_mock`. Currency-specific amount columns cannot be mixed. |
| `entitlements` | Unique user/product access grant; order-sourced grants link to an order. A review and download must reference an entitlement. |
| `downloads` | Durable per-success download history. Composite FK ensures the user/product match the authorizing entitlement. |
| `download_quotas` | **The one authoritative quota source:** one row per user; `download_limit`, `downloads_used`, `period_start`, and `period_end`. Do not maintain a second counter on `users` or `memberships`. |
| `membership_plans` | Plan price in VND/USD, quota allowance, billing interval and active flag. |
| `memberships` | User's plan and future billing-period/provider fields. No recurring charge or subscription processor is implemented. |
| `wishlist_items` | Normalized user/product join; composite primary key prevents duplicates. |
| `reviews` | One review per user/product; a trigger requires an active entitlement. |
| `coupons` | Unique case-insensitive code, percentage or currency-specific fixed VND/USD discount, thresholds/caps, usage count and limits. |
| `coupon_users` | Normalized allow-list for coupons; no rows means unrestricted. |
| `password_reset_tokens` | Unique SHA-256 token hashes with expiry and nullable `used_at`; raw reset tokens are never persisted. |
| `articles` | Relational editorial content with optional author user and copied display-name/avatar fields. |

### Constraints, indexes, and data safety

- IDs are text so existing application identifiers can be carried forward. Unique indexes protect lower-cased user email, category slug and coupon code; product, creator and article slugs are unique. Session and reset token hashes are unique.
- `order_items` preserve sale-time display/price/file metadata rather than relying on mutable product fields. Review and wishlist uniqueness, and user/product entitlement uniqueness, are enforced by the database.
- Foreign-key delete behavior is deliberate: wishlist, sessions, reset tokens and coupon allow-list entries cascade; category-parent and optional creator/seller/author/moderator/coupon references are cleared with `SET NULL`; order, payment, order-item, product, entitlement and review history is restricted from destructive deletes. Prefer archive/status changes for catalog and editorial records. Referenced IDs cascade on update.
- Timestamps are `timestamptz`; VND uses whole-unit `numeric(14,0)`, and USD uses `numeric(12,2)`. Coupon thresholds/caps use the corresponding currency-specific types. Do not use floating-point for money.
- `record_download(user_id, product_id)` locks the user's quota row, requires an active entitlement and remaining quota, and inserts the history record and increments the quota in the same transaction. Call it only after the application authenticates the user; it does not replace session authorization or file-delivery protection. The caller is responsible for advancing/resetting the quota period.
- `consume_password_reset_token(token_hash)` locks an unexpired, unused hash and marks it used in the same transaction; concurrent second use is rejected. The application remains responsible for generating/delivering the raw token securely and updating the password.
- Coupons should be validated and consumed by trusted server logic in a transaction; this phase defines their relational allow-list, status, expiry, counters and bounds, but does not implement checkout against PostgreSQL.
- The application currently labels payment and membership activation as development mocks. Database seed payment rows use `development_mock`; nothing here enables real payment, recurring billing, email, or file storage.

## Local setup and validation

Use a local development PostgreSQL database that you own. Create an empty database using your PostgreSQL installation (for example `createdb designvault`). Copy `.env.example` to `.env.local`, then set `DATABASE_URL` to that database and replace the admin/member/seller seed-password placeholders and `DESIGNVAULT_DB_SEED_SALT` with distinct long random, local-only values. The seed script derives a separate scrypt password hash for each clearly synthetic user account; it never stores a sample plaintext password. No credentials belong in tracked files.

Make `psql` available on `PATH`, or set `PG_BIN` to its directory. From the project root:

```powershell
npm run db:setup
npm run db:verify
```

`db:setup` is for a **new, empty database**: it applies the foundation schema, inserts deterministic development fixtures and checks seed counts, keys, entitlement checks, and transactional quota behavior. It intentionally fails rather than destructively replacing an existing schema. `db:seed` can be repeated safely; `db:verify` reruns validation. Run these commands manually: the app does not load `DATABASE_URL` or read/write this database.

The seed comprises 3 users, 1 hashed-token session, 3 categories, 1 creator, 3 products, 3 plans, 1 order, 1 item, 1 development mock payment, 1 entitlement, 1 quota, 1 download, 1 membership, 1 wishlist item, 1 review, 2 coupons (percentage and fixed-VND), 1 coupon allow-list entry, 1 expiring reset-token hash, and 1 draft article. URLs and content use the reserved `example.invalid` domain.
