# DESIGNVAULT — Product QA / UX Consistency Audit

**Audit date:** 2026-10-02  
**Scope:** Current Next.js source and the running site at `localhost:3000`. No application code or `.data/designvault.json` was changed.  
**Summary:** 21 findings — original severity **P0: 0 · P1: 3 · P2: 15 · P3: 3**. UX/auth correction pass resolved 10 findings (P1: 3, P2: 6, P3: 1); 11 remain open.

## Audit coverage and evidence

- Crawled 62 public, dynamic, account, seller, and admin page URLs. Each page response was HTTP 200; protected pages then rendered the signed-out login state in the client. Invalid product/article pages also rendered not-found copy but returned HTTP 200.
- Checked representative layouts at 390×844, 430×932, 768×1024, 1024×768, 1280×720, and 1440×900. Captured homepage screenshots at all six sizes and Explore screenshots at 390, 768, 1024, and 1440 widths. No document-level horizontal overflow was found; the 1024px header wrapping and 390px hero overlap below are visual defects not detected by the overflow check.
- No broken images, failed network requests, or uncaught page errors were observed. Guest `/api/auth/me` 401s and the invalid-article API 404 were expected responses. A React duplicate-key warning was reproduced on five product detail pages.
- `npx tsc --noEmit --incremental false`: PASS. `npm run lint -- --quiet`: PASS. Four read-only Playwright checks (discovery, failed login, signed-out protection, invalid product): PASS. `QA_REPORT.md` records the full 12/12 suite as passing; the full suite was not rerun because registration/order cases write to the shared JSON store. Production build was not rerun during this read-only audit.
- The repository uses `.data/designvault.json`; PostgreSQL is not present. Recommendations that concern actual payment settlement, email delivery, or protected binary files are explicitly separated as blocked/mock limitations.

## Findings

### DV-QA-001 — Success page reports payment success without a verified order

- **STATUS:** RESOLVED — success now renders only after the signed-in order lookup returns a completed order with paid status; missing/unauthorized orders show an explicit verification state.

- **SEVERITY:** P1 High
- **AREA:** Checkout / purchase status
- **ROUTE:** `/checkout/success?orderId=missing`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Open the route directly while signed out, or use an unknown order ID while signed in.
- **EXPECTED:** Show confirmation only after the requested order is successfully loaded and verified as completed/paid; otherwise show an invalid-order or pending/error state.
- **ACTUAL:** The page unconditionally displays “Thanh toán thành công” and says the order is in the library. The order lookup fails (401 signed out; no order for an unknown ID), but the success UI remains.
- **ROOT CAUSE:** The success heading and entitlement claim are rendered independently of the optional `order` state; failed fetches are converted to `null` without an error state.
- **RECOMMENDED FIX:** Gate success rendering on a successful, authorized order response and its payment state; add loading and not-found/failed states.
- **EVIDENCE:** `src/app/checkout/success/page.tsx:4`; live browser showed success copy for `orderId=missing`; `/api/orders/missing` returned 401 while signed out.

### DV-QA-002 — Monthly download quota never rolls over

- **STATUS:** RESOLVED — server quota access and download recording now roll usage at the next UTC calendar-month boundary and normalize the former fixed reset date.

- **SEVERITY:** P1 High
- **AREA:** Downloads / membership / quota
- **ROUTE:** `/pricing`, `/account/downloads`, `/api/download/[productId]`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Create a user, consume the plan limit, then cross the displayed reset date.
- **EXPECTED:** The quota period and reset time should match the advertised “lượt tải / tháng” policy.
- **ACTUAL:** New-user quotas are initialized with `resetAt: '2027-01-01'`; download recording only increments `downloadsUsed` and checks it against `downloadLimit`. `getQuota` does not reset usage when `resetAt` passes. An exhausted quota therefore stays exhausted indefinitely.
- **ROOT CAUSE:** A fixed seed date is used in the JSON store and there is no rollover logic, while pricing labels the limit monthly.
- **RECOMMENDED FIX:** Define the actual quota period and implement server-authoritative rollover before the DB migration so the persisted model and UI agree.
- **EVIDENCE:** `src/server/store.ts:160,268-299`; `src/app/pricing/page.tsx:100`.

### DV-QA-003 — Mobile header menu is a no-op on non-home routes

- **STATUS:** RESOLVED — menu state and overlay are owned by the shared header; Explore mobile navigation is covered by Playwright.

- **SEVERITY:** P1 High
- **AREA:** Navigation / responsive UX
- **ROUTE:** `/explore`, `/products/[id]`, `/categories/*`, `/articles/*`, `/account/*`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** At a mobile viewport, open `/explore` and tap the header hamburger.
- **EXPECTED:** Open the site navigation or provide an equivalent mobile route menu.
- **ACTUAL:** Nothing opens. The mobile hamburger on `/` opens the FullMenu; on `/explore` the same button is wired to an empty callback. `MobileNav` is rendered only on the homepage, leaving no replacement navigation on other routes.
- **ROOT CAUSE:** Shared `Header` requires `onMenuOpen`, but most route pages pass `() => undefined`; only `src/app/page.tsx` mounts and wires `FullMenu`.
- **RECOMMENDED FIX:** Make menu behavior part of the shared header/layout, or provide a functional mobile navigation for every route that renders the header.
- **EVIDENCE:** `src/components/Header.tsx:83-89`; `src/app/explore/page.tsx:66`; interaction test: `/explore` hamburger produced no menu, while `/` did.

### DV-QA-004 — Header search route has no search control

- **STATUS:** RESOLVED — `/search` now has a labeled query form, result/empty/error states, retry, and a query-preserving Explore handoff.

- **SEVERITY:** P2 Medium
- **AREA:** Discovery / search
- **ROUTE:** `/search`
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Click the desktop header’s “Tìm kiếm” link, or open `/search` without a `q` parameter.
- **EXPECTED:** Allow the user to enter or change a query and submit the search.
- **ACTUAL:** The page has no input. It displays `Kết quả cho “”` and shows all 10 catalog products as results, so the header search path cannot initiate a search.
- **ROOT CAUSE:** `SearchResults` reads only `useSearchParams().get('q')`; the page renders results but no query form.
- **RECOMMENDED FIX:** Add a labeled search input and submit/navigation behavior, or route the header action to a search-capable control on Explore.
- **EVIDENCE:** `src/components/Header.tsx:74`; `src/app/search/page.tsx:16-18,51`; live DOM contained zero inputs and ten product links at `/search`.

### DV-QA-005 — The seeded “UI/UX Design” category has no matching products

- **SEVERITY:** P2 Medium
- **AREA:** Catalog data / category discovery
- **ROUTE:** `/categories/ui-ux-design`
- **CLASSIFICATION:** DATA ISSUE
- **REPRODUCTION:** Open the category from `/categories` or request `/api/products?category=ui-ux-design`.
- **EXPECTED:** Show products classified under the active UI/UX category, or omit a category that has no products.
- **ACTUAL:** The page displays “Danh mục hiện chưa có tài nguyên nào”; the API returns zero products, while four products are in “UI Kits” and use `categoryTag: "UI/UX"`.
- **ROOT CAUSE:** Seed category name is `UI/UX Design`, but product filtering matches exact category/name/slug/tag fields and does not map the “UI/UX” tag to that seeded category.
- **RECOMMENDED FIX:** Establish one canonical category ID/slug mapping for product records and filters; remove duplicate/unused category concepts if they are not intended.
- **EVIDENCE:** `src/server/store.ts:56-59`; `src/data-access/catalog.ts:98-105`; live category query counts: `ui-ux-design=0`, `ui-kits=4`.

### DV-QA-006 — “Bộ sưu tập” trending link is ignored by Explore

- **STATUS:** RESOLVED — Explore initializes sorting from the URL and maps `trending` to the supported popular sort.

- **SEVERITY:** P2 Medium
- **AREA:** Navigation / sorting
- **ROUTE:** `/explore?sort=trending`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Click “BỘ SƯU TẬP” in the header or open the URL directly.
- **EXPECTED:** Apply a trending/popular sort and show that sort in the control.
- **ACTUAL:** Explore selects “featured” and returns to the default order; the URL parameter has no effect.
- **ROOT CAUSE:** Explore initializes `sort` to `featured` without reading search params; its options omit `trending`. Catalog sorting recognizes `popular` and `rating`, not `trending`.
- **RECOMMENDED FIX:** Align the link, Explore control, and API sort vocabulary; initialize controls from URL parameters.
- **EVIDENCE:** `src/components/Header.tsx:46`; `src/app/explore/page.tsx:15,82-86`; `src/data-access/catalog.ts:117-124`; runtime select value remained `featured`.

### DV-QA-007 — Desktop header wraps and crowds at the 1024px breakpoint

- **STATUS:** RESOLVED — full desktop navigation now waits until the `xl` breakpoint; narrower viewports retain compact actions and the menu.

- **SEVERITY:** P2 Medium
- **AREA:** Responsive layout / navigation
- **ROUTE:** `/` and all routes using `Header`, viewport 1024×768
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** View the homepage at 1024×768.
- **EXPECTED:** Header links and actions remain readable and aligned without forced multi-line labels or crowding.
- **ACTUAL:** Desktop navigation activates at `lg` (1024px), but the logo, four nav links, and many right-side actions do not fit comfortably. Labels wrap to multiple lines; measured header height was 124px versus 84px at 1440px. The captured 1024px screenshot shows the wrapped, crowded row.
- **ROOT CAUSE:** The desktop breakpoint is used before there is sufficient width for the full navigation and its action group.
- **RECOMMENDED FIX:** Adjust the breakpoint or reduce/condense the desktop action set at tablet widths; retain the mobile menu until the full row fits.
- **EVIDENCE:** `src/components/Header.tsx:40-92`; responsive screenshot `qa-home-1024.png` in session audit artifacts; measured nav item heights reached 40–60px at 1024px and 20px at 1440px.

### DV-QA-008 — Homepage hero CTA is partially covered by the fixed mobile navigation

- **STATUS:** RESOLVED — mobile hero content/counter use additional bottom clearance; Playwright asserts the primary CTA ends above the fixed navigation.

- **SEVERITY:** P2 Medium
- **AREA:** Responsive layout / conversion CTA
- **ROUTE:** `/`, viewport 390×844
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** View the homepage on a 390×844 viewport.
- **EXPECTED:** Keep the hero action fully visible and tappable above the fixed bottom navigation.
- **ACTUAL:** The first hero CTA occupies y=724–780 while the fixed mobile bar starts at y=771, covering the bottom 9px of the CTA.
- **ROOT CAUSE:** Hero content is anchored near the viewport bottom without accounting for the fixed `MobileNav` height.
- **RECOMMENDED FIX:** Add safe-area/mobile-nav spacing to hero content or reserve vertical space for the fixed bar.
- **EVIDENCE:** `src/components/HeroSlider.tsx:300-335`; `src/components/MobileNav.tsx:18-20`; screenshot `qa-home-390.png`; measured overlap: 9px.

### DV-QA-009 — Product rating data conflicts with the reviews shown on detail pages

- **SEVERITY:** P2 Medium
- **AREA:** Product data consistency / reviews
- **ROUTE:** `/products/ui-sys-pro`
- **CLASSIFICATION:** DATA ISSUE
- **REPRODUCTION:** Compare the public product API and the product detail review section.
- **EXPECTED:** The displayed rating and review count should reflect the same review source or be explicitly identified as sample data.
- **ACTUAL:** `/api/products/ui-sys-pro` reports rating 4.9 and 128 reviews; `/api/reviews?productId=ui-sys-pro` returns zero reviews and the detail page displays “Đánh giá (0)”.
- **ROOT CAUSE:** Seeded aggregate rating/count fields and the live JSON review collection are independent; the detail view counts only returned reviews.
- **RECOMMENDED FIX:** Derive rating/count from approved reviews, or clearly label seeded aggregates and make the detail display consistent.
- **EVIDENCE:** `src/data/assets.ts:35-36`; `src/app/products/[id]/ProductDetailClient.tsx` review heading; live API responses returned `4.9/128` versus `0`.

### DV-QA-010 — Checkout item price does not reflect quantity

- **SEVERITY:** P2 Medium
- **AREA:** Checkout / price presentation
- **ROUTE:** `/checkout`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Put quantity 2 or more of a product in the cart and inspect the order summary.
- **EXPECTED:** Each row’s displayed amount should equal unit price × quantity, or be clearly labeled as unit price.
- **ACTUAL:** The title shows `× quantity`, but the adjacent amount is only `product.price.vnd`; the order total includes quantity, so row details and total disagree.
- **ROOT CAUSE:** The summary renders the unit price without multiplying by `quantity` or labeling it as a unit price.
- **RECOMMENDED FIX:** Show per-line totals and preserve the authoritative server-calculated order total.
- **EVIDENCE:** `src/app/checkout/page.tsx:159-164`.

### DV-QA-011 — Duplicate React keys produce console warnings on product pages

- **SEVERITY:** P3 Low
- **AREA:** Product detail / runtime console
- **ROUTE:** `/products/ui-sys-pro`, `/products/brand-guidelines`, `/products/ui-dashboard`, `/products/wireframe-kit`, `/products/glass-icons`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Open a listed product page and inspect the browser console.
- **EXPECTED:** Product metadata chips render with unique React keys and no warnings.
- **ACTUAL:** React reports duplicate key `Figma`; it appears in both the product formats and software lists.
- **ROOT CAUSE:** The detail page concatenates both arrays and uses the displayed string as the key without deduplicating or namespacing it.
- **RECOMMENDED FIX:** Use a stable unique key per source/value or deduplicate identical chips.
- **EVIDENCE:** `src/app/products/[id]/ProductDetailClient.tsx:150`; browser console warning reproduced on all five listed pages.

### DV-QA-012 — “Nâng cấp Pro” leads to Explore, not pricing

- **STATUS:** RESOLVED — the shared Pro CTA links to `/pricing`, where paid membership billing remains clearly unavailable.

- **SEVERITY:** P2 Medium
- **AREA:** Pricing / upgrade CTA
- **ROUTE:** Header on all desktop routes
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Click “NÂNG CẤP PRO”.
- **EXPECTED:** Open `/pricing` or explain the unavailable upgrade path.
- **ACTUAL:** It opens `/explore`; no membership pricing or upgrade information is shown.
- **ROOT CAUSE:** The CTA is hardwired to `/explore`.
- **RECOMMENDED FIX:** Link to `/pricing`; keep paid plan unavailability explicit there.
- **EVIDENCE:** `src/components/Header.tsx:67-73`.

### DV-QA-013 — Explore asset cards appear clickable, but clicking the card body does nothing

- **SEVERITY:** P2 Medium
- **AREA:** Product discovery / touch interaction
- **ROUTE:** `/explore`
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Click a card body/title rather than the overlaid “Xem Chi Tiết” link.
- **EXPECTED:** Open the product or provide a clear, always-visible product link.
- **ACTUAL:** The card root has a pointer cursor but its optional `onClick` is not supplied by Explore; only the link inside the image hover overlay navigates. On touch devices that hover-dependent action is not discoverable.
- **ROOT CAUSE:** `AssetCard` mixes an optional click callback with a nested hover-only route link; Explore does not provide the callback.
- **RECOMMENDED FIX:** Make the image/title area a real product link, or provide an explicit visible action that works on touch and keyboard.
- **EVIDENCE:** `src/components/AssetCard.tsx:70-78,102`; `src/app/explore/page.tsx:100`.

### DV-QA-014 — “Dùng thử trực tiếp” is a dead button

- **SEVERITY:** P2 Medium
- **AREA:** Product preview / CTA behavior
- **ROUTE:** Homepage `AssetDetailPanel`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Open an asset overview panel and press “DÙNG THỬ TRỰC TIẾP”.
- **EXPECTED:** Open a real preview, or present the feature as unavailable/disabled.
- **ACTUAL:** The control is a button with no click handler or destination.
- **ROOT CAUSE:** The preview CTA is rendered without a behavior contract.
- **RECOMMENDED FIX:** Wire it to an available product preview, or clearly mark it unavailable instead of presenting an active button.
- **EVIDENCE:** `src/components/AssetDetailPanel.tsx:165-167`.

### DV-QA-015 — Seller forms are shown to authenticated non-sellers

- **SEVERITY:** P2 Medium
- **AREA:** Seller authorization UX
- **ROUTE:** `/seller/products/new`, `/seller/products/[id]/edit`
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Sign in as a regular member and open a seller form.
- **EXPECTED:** Explain that seller permission is required before showing an editing form.
- **ACTUAL:** The pages use `RequireAuth` only and render the form. Submission then receives 403 from the server and shows a generic create/save failure.
- **ROOT CAUSE:** Client routes check only authentication; server APIs check seller/admin role.
- **RECOMMENDED FIX:** Add a seller-role gate and a clear publisher onboarding/permission state, while retaining API authorization.
- **EVIDENCE:** `src/app/seller/products/new/page.tsx:5-7`; `src/app/seller/products/[id]/page.tsx:9-16`; `src/app/api/seller/products/route.ts:3-5`.

### DV-QA-016 — Registration discards the protected route’s `returnTo`

- **STATUS:** RESOLVED — login and registration preserve only a validated local destination and return there after auth succeeds.

- **SEVERITY:** P2 Medium
- **AREA:** Authentication / return navigation
- **ROUTE:** `/login?returnTo=/account/wishlist` → `/register`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Follow a protected wishlist redirect to login, then choose “Đăng ký”.
- **EXPECTED:** After registration, return to the original requested route.
- **ACTUAL:** The login page links to `/register` without the query parameter; registration always replaces the route with `/account`.
- **ROOT CAUSE:** `returnTo` is consumed only by login and is not passed through the registration route.
- **RECOMMENDED FIX:** Preserve a validated local `returnTo` through the registration link and use it after successful registration.
- **EVIDENCE:** `src/app/login/page.tsx:28-30`; `src/app/register/page.tsx:12-13`; observed register link was exactly `/register`.

### DV-QA-017 — Not-found UI is served with HTTP 200

- **SEVERITY:** P2 Medium
- **AREA:** Routing / not-found semantics
- **ROUTE:** `/products/does-not-exist`, `/articles/no-such-article`
- **CLASSIFICATION:** BUG
- **REPRODUCTION:** Request either URL directly and inspect status and body.
- **EXPECTED:** Return HTTP 404 with the not-found page.
- **ACTUAL:** Both direct requests return HTTP 200 while displaying not-found text; the article’s client-side API request itself returns 404.
- **ROOT CAUSE:** The article route resolves its not-found state after client hydration; observed product fallback also returns 200 despite the `notFound()` UI path.
- **RECOMMENDED FIX:** Resolve missing records on the server and return the framework’s actual 404 response.
- **EVIDENCE:** Direct route crawl and `fetch()` both observed status 200; `src/app/products/[id]/page.tsx:25`; `src/app/articles/[slug]/page.tsx:66`.

### DV-QA-018 — Footer newsletter CTA silently does nothing

- **SEVERITY:** P2 Medium
- **AREA:** Footer / conversion
- **ROUTE:** All routes rendering `Footer`
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Enter a valid email and submit “ĐĂNG KÝ”.
- **EXPECTED:** Confirm subscription, show a useful unavailable state, or disable the control until implemented.
- **ACTUAL:** Submission is prevented with no request, confirmation, or error feedback.
- **ROOT CAUSE:** The form handler only calls `preventDefault()`.
- **RECOMMENDED FIX:** Connect a subscription endpoint or visibly mark the feature unavailable and avoid presenting a working registration CTA.
- **EVIDENCE:** `src/components/Footer.tsx:75-85`.

### DV-QA-019 — Password recovery is not reachable from the login form

- **STATUS:** RESOLVED — login now links to `/forgot-password`; the existing email-delivery limitation remains visible there.

- **SEVERITY:** P3 Low
- **AREA:** Authentication / account recovery
- **ROUTE:** `/login`
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Open `/login` and look for a recovery link.
- **EXPECTED:** Provide a route to `/forgot-password`.
- **ACTUAL:** The login form links only to registration; the password recovery route exists but is not discoverable from login.
- **ROOT CAUSE:** No recovery link is rendered in the login form.
- **RECOMMENDED FIX:** Add a recovery link and keep the explicitly documented email-delivery limitation visible on the recovery page.
- **EVIDENCE:** `src/app/login/page.tsx:30`; `/forgot-password` is an existing route.

### DV-QA-020 — Footer labels lead to unrelated placeholder pages

- **SEVERITY:** P3 Low
- **AREA:** Footer information architecture
- **ROUTE:** Footer links
- **CLASSIFICATION:** CONTENT ISSUE
- **REPRODUCTION:** Follow “Changelog”, “Trạng thái hệ thống”, “Tuyển dụng”, “Điều khoản”, “Chính sách bảo mật”, or “Giấy phép”.
- **EXPECTED:** Open content matching the link label, or clearly indicate that the page is not available.
- **ACTUAL:** Changelog/system status/careers all open `/articles`; legal/privacy/license links open the homepage.
- **ROOT CAUSE:** Footer destinations are placeholders, not content-specific routes.
- **RECOMMENDED FIX:** Link to real destinations when available; otherwise remove or visibly mark unsupported links rather than redirecting to unrelated content.
- **EVIDENCE:** `src/components/Footer.tsx:36-62`.

### DV-QA-021 — Full-screen menu does not trap keyboard focus

- **SEVERITY:** P2 Medium
- **AREA:** Accessibility / overlay navigation
- **ROUTE:** Homepage mobile menu
- **CLASSIFICATION:** UX ISSUE
- **REPRODUCTION:** Open the hamburger menu and press Tab past the last social link.
- **EXPECTED:** Keep focus within the open overlay until it closes, expose the overlay as a dialog/menu, and restore focus to its trigger on close.
- **ACTUAL:** After the nine focusable controls inside the menu, focus advances to product links behind the overlay. The overlay has no dialog semantics or focus-management behavior.
- **ROOT CAUSE:** `FullMenu` renders a fixed visual overlay and handles Escape/body scroll only; it does not set dialog semantics or contain focus.
- **RECOMMENDED FIX:** Add appropriate menu/dialog semantics, focus entry and return, and a focus trap or inert background while open.
- **EVIDENCE:** `src/components/FullMenu.tsx:54-110`; keyboard test showed focus moved from `DRIBBBLE` to the underlying hero CTA.

## TOP PRIORITY FIX LIST

### A. MUST FIX

- **DV-QA-005 / DV-QA-009:** Resolve category and rating/review data contracts before persisting them in PostgreSQL.
- **DV-QA-017:** Return real 404 status for unknown records.

### B. SHOULD FIX

- **DV-QA-010 / DV-QA-013–015:** Show quantity-aware checkout lines; make touch card/preview actions functional; align seller guards.
- **DV-QA-018 / DV-QA-021:** Remove the silent newsletter action and make overlay keyboard behavior accessible.

### C. POLISH

- **DV-QA-011:** Eliminate duplicate React keys and console warnings.
- **DV-QA-020:** Remove misleading footer placeholder destinations.

### D. NOT A BUG

- Signed-out `/api/auth/me`, `/api/membership`, and protected download requests returning 401 are intended authorization behavior.
- The free-product claim requiring a signed-in session is consistent with the current server entitlement flow.
- Active horizontal filter pills extending beyond the viewport are inside horizontally scrollable controls; they did not cause document-level horizontal overflow.
- Pro/Studio billing being unavailable is communicated on pricing and is not a production payment flow.
- No broken image assets, failed network requests, or uncaught browser exceptions were found during the route crawl.

### E. BLOCKED BY DATABASE / PAYMENT / STORAGE

- Current successful payment is handled by `MockPaymentProvider`; no real gateway settlement is verified. Keep it labeled mock/development.
- Persistence remains a process-local JSON file without database transactions/concurrency guarantees.
- `/api/download/[productId]` returns a protected development text response, not a real private archive/object-storage download.
- Password reset email delivery, article CMS persistence, seller payout, and complete product media upload remain unavailable. These are explicitly limited/mocked capabilities, not evidence of production readiness.
- Authenticated successful-purchase, quota-exhaustion, and actual binary-download journeys were not exercised in this audit because they mutate the shared JSON store. The API/source currently supplies the server checks; they still need isolated integration tests before release.

## Final assessment

**TOTAL FINDINGS:** 21  
**P0 Critical:** 0  
**P1 High:** 3 original (0 open; all resolved)  
**P2 Medium:** 15 original (9 open; 6 resolved)  
**P3 Low:** 3 original (2 open; 1 resolved)

**FRONTEND READY FOR DATABASE: NO** — resolved the false checkout-success state, quota rollover, mobile navigation, search path, trending sort, responsive header/hero gaps, upgrade destination, registration return path, and recovery discovery. Category mapping, review aggregates, quantity display, several touch/keyboard actions, and HTTP not-found semantics remain before treating the current UX/data contract as a stable migration baseline. This is not a recommendation to begin PostgreSQL implementation now.
