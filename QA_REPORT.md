# DESIGNVAULT QA Report

## Automated checks

- `npx tsc --noEmit`: PASS
- `npm run build`: PASS; 76 pages generated in isolated `.next-playwright` output (two Turbopack warnings about JSON-store filesystem tracing)
- `npm run lint -- --quiet`: PASS
- `npm run smoke:http`: PASS; public 200 routes, product API 404, and signed-out API 401 guards verified against the isolated production build at `127.0.0.1:3101` with `.data-playwright` storage
- `npx playwright test e2e/frontend-freeze.spec.ts`: PASS; 29/29 tests passed against the DEVELOPMENT server using isolated `.data-playwright` storage and a per-run Playwright artifact directory

## Manual acceptance checks

Additional integration checks should use an isolated JSON store:

- server-authoritative price recalculation and verified successful mock-order entitlement
- entitlement visibility in the account library
- non-entitled download rejection and exhausted-quota download rejection
- admin-only product, order, and user APIs
- seller ownership checks, review entitlement checks, coupon redemption limits, and one-time reset-token checks
- required password-salt configuration, private upload type/size validation, and server-side coupon redemption limits
- cross-user order access denial

## Browser QA completed

- `/` homepage: PASS; compact cinematic hero/search, API-backed featured categories, four selected catalog assets, and footer rendered. Long editorial, font tester, testimonial, and timeline sections are no longer mounted on the homepage.
- `/explore`: PASS; category/sort controls, responsive-grid structure, product links, cart actions, wishlist actions, and empty-state-capable rendering present.
- `/products/ui-sys-pro`: PASS; product metadata, gallery controls, add-to-cart, wishlist, related products, reviews, and not-found-capable route rendered.
- `/admin` while signed out: PASS; redirected to `/login?returnTo=%2Fadmin`.
- `/admin/reviews` while signed out: PASS; protected route renders the session-check state before redirecting.
- `/articles/2`: PASS; public article detail renders with real navigation and editorial content.
- `/products/does-not-exist`: PASS in server HTML; product-specific not-found UI is returned.
- `/account/downloads`: server-authorized download action now reports quota, entitlement, success, and error states in the UI.
- `/account/recently-viewed`: local history removes duplicates, caps entries, and ignores invalid product responses.
- `/admin/{products,categories,orders,users,reviews,coupons,membership}`: route surfaces added using existing APIs; review moderation is wired.

## Release QA evidence

- Browser-rendered `/` and `/explore` at 1280x720: PASS; no horizontal overflow was detected with `document.documentElement.scrollWidth`.
- Browser-rendered `/articles/2`: PASS; editorial detail content and real navigation rendered.
- `/account` while signed out: PASS in Playwright; redirects to login with `returnTo`.
- `/login` and `/register`: PASS in Playwright; labeled validation, password requirements and visibility, confirmation feedback, duplicate/wrong-credential errors, demo login, refresh persistence, logout, and protected-route `returnTo` are covered.
- The homepage compatibility/orbit section `section#tuong-thich` is removed; the remaining cinematic homepage sections are preserved.
- HTTP smoke checks for `/`, `/explore`, `/search?q=ui`, `/categories`, `/categories/ui-kits`, `/products/ui-sys-pro`, `/cart`, `/pricing`, `/articles`, `/articles/2`, `/creators/vault-studio`, and an invalid product route: PASS with HTTP 200 and expected DESIGNVAULT HTML.
- HTTP authorization checks: `/api/auth/me` 401, `/api/membership` 401, and `/api/download/ui-sys-pro` 401 while signed out: PASS.
- Register/session refresh/logout, invalid login, authenticated checkout payment failure, signed-out protection, invalid product handling, and responsive checks are PASS in Playwright.
- `e2e/frontend-freeze.spec.ts`: PASS with real `@playwright/test` execution; the DEVELOPMENT server is required to exercise the DEVELOPMENT-only browser mock-auth adapter. Server auth API behavior remains separately covered.
- The Explore price-model filter exposes the supported `premium` catalog tier; search/filter regression coverage passes.
- Product links expose real Next.js URLs and direct route navigation resolves to the product page.
- Fixed the header article link to use `/articles` instead of an unverified homepage anchor.
- Added a functional `Mua ngay` product-detail action that adds the product to the existing cart and navigates to checkout.
- Added real Playwright dependency/configuration and expanded the freeze spec for auth, checkout failure, protected APIs, discovery, invalid routes, and all required viewports.
- UX/auth correction pass: homepage product cards no longer show prices; Explore owns catalog filters and URL state; `/search` accepts/submits queries; shared mobile navigation works on every header route; Pro CTA opens `/pricing`; validated `returnTo` survives registration; recovery is linked from login.
- DEVELOPMENT mock auth stores only demo users/session in the namespaced `designvault:development-mock-auth` browser key; it is not production authentication. Existing server auth endpoints remain intact and are used outside DEVELOPMENT. Local mock users do not receive server entitlements. Membership selection is informational only. Checkout success requires an authenticated, verified completed/paid order.
- Server-side JSON quota handling now rolls usage at the next UTC calendar-month boundary and normalizes the old fixed reset date; E2E seeds an expired quota in its isolated store and verifies server-side rollover. E2E also covers search-to-Explore filtering/sort, cart quantity/removal/refresh, wishlist add/remove/refresh, pricing limitations, mobile hero clearance, menu navigation, and invalid success URLs.

## Known development limitations

Payment processing, subscription billing, email delivery, and private binary/object storage are development implementations. Production readiness requires a durable database, real payment provider, private storage with signed URLs, rate limiting, CSRF strategy, malware scanning, and audit logging.

Automated viewport checks at 320px, 390px, 430px, 768px, 1024px, 1280px, and 1440px verify no document overflow; the mobile hero spacing and shared navigation also have assertions. Screenshot-based visual review and authenticated download/seller/admin mutation paths remain additional release checks.

## Remaining frontend gaps

- Article CMS has no backing API; `/admin/articles` is explicitly labelled `CHƯA TRIỂN KHAI`.
- Product media upload/association and protected-file management are only partially exposed by the current seller/admin UI because the existing upload API does not provide complete CRUD fields.
- Membership currently exposes Free/Pro/Studio development plans; recurring Monthly/Yearly/VIP billing is not implemented and is labelled as development-only.
- Browser console/network inspection outside the covered assertions remains release QA work.

## Canonical UI status strings

The frontend uses the required labels `MOCK PAYMENT / DEVELOPMENT`, `PAYOUT CHƯA TRIỂN KHAI`, `THANH TOÁN GÓI THÀNH VIÊN CHƯA TRIỂN KHAI`, `PREVIEW ONLY`, `PROTECTED DOWNLOAD`, `Bạn đã hết lượt tải`, and `Mua gói tải` for their corresponding states; mandatory fallback copy is sourced from `src/constants/ui-strings.ts`.

## Release decision

**FRONTEND FREEZE READY: YES** — production build, TypeScript, lint, HTTP smoke checks, 29/29 Playwright tests, responsive checks, search/discovery/filtering, server auth API and DEVELOPMENT mock-session flows with validated `returnTo`, checkout failure preservation, quota rollover, signed-out protection, and invalid checkout-success handling pass. **UX / DATABASE CONTRACT READY: NO** — 11 findings remain open in `QA_FINDINGS.md`, including category/review consistency and HTTP not-found semantics. DEVELOPMENT mock auth is browser-local and not production authentication. Production payment, membership billing, email delivery, private binary storage, and database-backed persistence remain unimplemented/development-only as detailed above.
