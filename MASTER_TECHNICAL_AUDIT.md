# DESIGNVAULT / DesignHub — Technical Audit & Master Implementation Plan

**Ngày kiểm toán:** 15-10-2026  
**Đối tượng:** checkout `C:\Users\Lenovo\.gemini\antigravity\scratch\designvault`  
**Phạm vi:** mã nguồn, cấu hình, tài liệu, lịch sử phiên còn truy xuất được; đây là kiểm toán tĩnh, không phải pentest.  
**Độ tin cậy:** cao với trạng thái mã hiện tại; hạn chế với các giai đoạn lịch sử không còn artifact hoặc ảnh chụp gốc.

## Kết luận điều hành

DESIGNVAULT hiện không còn là prototype HTML/Vanilla JS: đây là ứng dụng marketplace Next.js App Router (`next` 16.3.5) với React 19.2.8, TypeScript 5, Tailwind CSS 4, Framer Motion 13.3, API Route Handlers và JSON store phía server. Playwright 1.63 và ESLint 9 được khai báo trong devDependencies; npm lockfile quản lý dependency. Giao diện cinematic ban đầu vẫn là lớp thương hiệu; sản phẩm đã mở rộng sang catalog, tài khoản, commerce, admin/seller và API. PostgreSQL đã có schema/seed/scripts riêng, nhưng ứng dụng vẫn đọc/ghi `.data/designvault.json`; không có adapter kết nối schema SQL trong luồng runtime.

| Chủ đề | Kết luận dựa trên checkout |
| --- | --- |
| Buyer/catalog | **Đã triển khai một phần lớn**: home, explore/search/category/product, cart, wishlist, checkout/order, pricing, account, download/entitlement routes |
| Seller/Admin | **Một phần**: route/UI và một số API mutation tồn tại; article CMS, media workflow, payouts và một số CRUD chưa hoàn chỉnh |
| Auth | **Hai chế độ khác nhau**: DEVELOPMENT dùng localStorage mock; ngoài DEVELOPMENT dùng API auth dựa trên JSON store. Cả hai đều không phải production identity service |
| Motion | CSS, browser APIs, requestAnimationFrame và Framer Motion; **không thấy GSAP/ScrollTrigger** trong dependency hay source |
| Prototype tĩnh | **Không thấy static-first build pipeline/UMD module**; code hiện tại đã là Next.js, có server-rendered/SSG/API routes |
| Database | **PostgreSQL foundation được khai báo** trong `database/` và `DATABASE_PHASE1.md`; chưa được ứng dụng sử dụng và trạng thái chạy PostgreSQL hiện tại chưa được xác nhận trong lần kiểm toán này |
| Mốc EditorVN/DesignHub | Người dùng đề cập các nhãn này; artifact/ảnh chụp/mã phiên bản tương ứng không có trong checkout và không được xác nhận trong phần lịch sử phiên truy xuất được. Không suy diễn nội dung hoặc lỗi đã sửa |
| Kiểm thử gần nhất có bằng chứng | Bản ghi hoàn thành công việc auth trước đó: TypeScript/lint/build/smoke PASS; Playwright 26/26 PASS. Không chạy lại các lệnh trong lần kiểm toán tài liệu này |

> **Tình trạng bảo mật/production:** không được coi ứng dụng là production-ready. JSON filesystem store, local mock auth, payment giả lập, file storage local, email reset chưa tích hợp gửi thư và các thiếu hụt vận hành là các giới hạn kiến trúc, không phải chi tiết có thể khắc phục bằng UI.

## 1. Bản đồ tiến trình và nguồn gốc yêu cầu

Lịch sử được đối chiếu từ các prompt còn lưu trong session history, checkpoint phiên auth và file tài liệu hiện có. Checkout không có `.git`/commit history, nên không thể so sánh mọi thay đổi với bản gốc bằng diff.

| Mốc | Bằng chứng lịch sử còn truy xuất được | Thay đổi/định hướng đối chiếu được trong source hiện tại | Trạng thái / độ tin cậy |
| --- | --- | --- | --- |
| 1 — DESIGNVAULT ban đầu | Prompt takeover ngày 17-09 yêu cầu kiểm toán project cinematic hiện hữu, không dựng lại landing page. Prompt P0.2 cùng ngày yêu cầu nối `CartContext`, `WishlistContext`, toast và product data vào UI, không redesign. | Cinematic homepage hiện gồm preloader, hero, featured assets, horizontal gallery, finder CTA, deep dive, statistics, editorial, font tester, testimonials, footer. Product/card/cart/wishlist đã được nối. Xem `src/app/page.tsx`, `src/components/*`, `src/context/*`. | **Đã xác nhận ở mức prompt/source.** Không có bản source lịch sử ban đầu để xác nhận “GSAP sơ khai”; source hiện tại không dùng GSAP. |
| 2 — EditorVN / ảnh chụp giao diện | Chỉ được nêu trong yêu cầu audit hiện tại; không tìm thấy ảnh EditorVN, attachment tương ứng hay prompt lịch sử có thể kiểm chứng trong dữ liệu truy xuất được. | Không thể lập bảng pixel-diff hoặc xác nhận thay đổi UX phát sinh từ ảnh. Source hiện tại dùng dark cinematic palette; các yêu cầu UX đã kiểm chứng gần nhất là auth/accessibility/mobile. | **Chưa xác minh.** Cần artifact gốc nếu cần truy xuất chính xác. |
| 3 — DesignHub / static-first đa nền tảng | Chỉ được nêu như một giai đoạn trong yêu cầu audit hiện tại; không thấy project/folder riêng, static build script, UMD module hoặc prompt đã lưu xác nhận quyết định này. | Checkout hiện là một ứng dụng Next.js duy nhất; `src/app` chứa server pages/API routes; `scripts/` chỉ có database, Playwright server, HTTP smoke. | **Chưa hiện thực theo bằng chứng source.** Đây có thể là hướng kế hoạch chứ không phải trạng thái hiện tại. |
| 4 — marketplace P0/P2 và backend | Session history ghi nhận P0.2 nối commerce UI ngày 17-09; P2 server/domain/API ngày 21-09; các đợt FE finalization/E2E ngày 22–24-09; DB foundation ngày 02-10. | Product/catalog, JSON-backed API, session/auth, orders, entitlements, quotas, seller/admin/review/coupon/category/articles APIs, SQL schema/seed được bổ sung. Xem `src/app/api/`, `src/server/`, `database/`, `DATABASE_PHASE1.md`. | **Có bằng chứng prompt và source.** DB là foundation tách biệt, chưa phải app runtime. |
| 5 — auth UX và xóa compatibility/orbit | Prompt được nhắc lại ngày 01–02-10: accessible login/register, DEVELOPMENT-only mock auth, giữ server auth, `returnTo`, E2E flows; chỉ bỏ `section#tuong-thich`. | `src/services/developmentMockAuthAdapter.ts`, `AuthContext`, auth pages, `AuthPageShell`, và `src/app/page.tsx`; regression/browser suite mở rộng đến 26 test. | **Đã thực hiện/được test** theo checkpoint và lần chạy cuối đã lưu. |

### Vòng lặp lỗi và sửa lỗi có bằng chứng

| Lỗi / quan sát | Bằng chứng và nguyên nhân | Xử lý/trạng thái |
| --- | --- | --- |
| Selector auth không duy nhất / truy vấn status-alert quá rộng trong Playwright | Checkpoint ghi nhận test selector ban đầu mơ hồ giữa label input và nút show/hide, cùng truy vấn role `status/alert` chạm nhiều vùng. | Selector được chuyển sang label chính xác/role cụ thể; test auth đích 9/9 sau đó pass và bộ đầy đủ sau cùng 26/26 pass. |
| Link bảng giá trong mobile FullMenu bị bottom navigation chặn | Lần chạy full suite ghi nhận `MobileNav` z-index 150 nhận pointer thay vì link menu; header chứa FullMenu ở stacking z thấp hơn. | `Header.tsx` tăng z-index khi `mobileMenuOpen` lên `z-[250]`, trên menu và mobile bar. Full suite 26/26 pass sau khi cô lập output. |
| Artifact Playwright bị đụng khi các suite chạy đồng thời | Log có `ENOENT` khi Playwright đóng context/trace trong `test-results`; chạy lặp lại không đồng thời vẫn lỗi trace, cho thấy output path dùng chung là yếu tố gây nhiễu. | `playwright.config.ts` dùng `.playwright-results-${process.pid}` riêng mỗi run và `.gitignore` bỏ qua pattern này; lần chạy cuối toàn bộ 26 test pass. |
| Cảnh báo filesystem tracing trong build | Next/Turbopack cảnh báo ở `src/server/store.ts` do dynamic filesystem access khi load/save JSON. | **Còn tồn tại**, không phải lỗi build; build pass nhưng cần xử lý nếu deployment bundle size/tracing thành vấn đề. |
| React duplicate key `Figma` | Browser dev log có cảnh báo hai sibling key `Figma`. Source dùng chuỗi format làm React key tại `AssetCard.tsx`/`AssetDetailPanel.tsx`, nhưng chưa xác định list cụ thể gây warning. | **Chưa xác nhận đã sửa** trong source hiện tại; cần xác định component/data gây duplicate trước khi sửa. |
| Next cảnh báo `scroll-behavior: smooth` | Dev log khuyến nghị `data-scroll-behavior="smooth"` trên `<html>`; root layout hiện dùng `className="dark scroll-smooth"`. | **Còn cảnh báo**; không làm hỏng suite. |
| Hero slider duplicate DOM IDs | Yêu cầu audit nêu lỗi này nhưng source hiện tại không có dấu vết lịch sử hoặc test chứng minh từng xảy ra. `HeroSlider` dùng key `slide.id`/`content-${slide.id}`, không có `.hero-controls-wrap` hay selector ID slider dạng đã nêu. | **Không thể xác nhận đã từng xảy ra hay đã được sửa.** Không khẳng định là resolved. |
| Scroll leak / khóa cuộn modal-menu | `FullMenu.tsx` và `AssetDetailPanel.tsx` mỗi component tự set `document.body.style.overflow` rồi reset về chuỗi rỗng. | Cơ chế khóa có thật, nhưng hai owner độc lập có thể reset lock của nhau nếu chồng lấp; chưa có lock manager hoặc kiểm thử chồng overlay để xác nhận race đã giải quyết. |
| GSAP ScrollTrigger lệch sau resize | Không thấy GSAP, ScrollTrigger, `ScrollTrigger.refresh()` hoặc cơ chế pin GSAP trong source. `HorizontalGallery` tự nghe resize và tính translate theo `windowWidth`; `AssetDeepDive` tự tính progress theo bounding box. | **Không phải bug GSAP được xác minh.** Không thể ghi nhận giải pháp `ScrollTrigger.refresh()` như code đã áp dụng. |
| Mobile optimization | Có touch swipe ở hero, custom cursor tự tắt trên touch, responsive CSS và reduced-motion CSS; nhưng hero vẫn chạy RAF parallax và scroll listeners gọi React state ở các section. | **Một phần**; kiểm thử layout đã chạy ở các viewport được liệt kê, chưa phải profiling/performance audit thiết bị thực. |

## 2. Ma trận công nghệ và mã nguồn

| Tầng công nghệ | Mô tả thành phần | File/module sử dụng | Nguồn prompt / yêu cầu | Trạng thái hiện tại |
| --- | --- | --- | --- | --- |
| HTML5 / DOM | App Router dùng JSX/TSX semantic `main`, `section`, `nav`, `header`, `form`; không có bộ HTML template tĩnh riêng | `src/app/layout.tsx`, `src/app/page.tsx`, các `src/app/**/page.tsx` | Takeover: giữ landing page, phát triển marketplace; auth brief: labels/a11y | **Implemented** qua React; không phải vanilla HTML deliverable |
| Preloader | Wordmark theo ký tự, progress 0–100%, fallback completion 2.6s, transform exit và callback | `src/components/Preloader.tsx#L8-L105`; mount/callback `src/app/page.tsx#L24-L40` | Cinematic DESIGNVAULT homepage | **Implemented**; progress mô phỏng theo timer, không gắn với trạng thái tải dữ liệu thực |
| Header / navigation | Header scroll state sau 100px, links desktop, mobile trigger; `FullMenu` dùng Framer Motion; mobile bottom nav riêng | `src/components/Header.tsx#L16-L122`, `src/components/FullMenu.tsx#L11-L134`, `src/components/MobileNav.tsx#L12-L69` | P0.2 commerce navigation, FE/mobile QA | **Implemented/iterated**; không có DOM id `#fullmenu`; test pricing menu phát hiện/fix stacking |
| Hero slider | Product featured fetch từ API, autoplay 6s, arrows, keyboard, wheel debounce, swipe ngang, counters/progress, mouse parallax | `src/components/HeroSlider.tsx#L21-L409` | Cinematic homepage; E2E home/mobile | **Implemented**; controls không có `.hero-controls-wrap`; không dùng GSAP |
| Discovery/Bento cards | Featured asset cards; `AssetCard` hỗ trợ `gridSpan=normal/tall/wide`, tilt hover, add-to-cart, wishlist, link detail | `src/components/FeaturedAssets.tsx`, `src/components/AssetCard.tsx#L15-L158`, `src/types/index.ts#L29-L64` | P0.2 nối product data/cart/wishlist | **Implemented một phần**; không tìm thấy toggle theme sáng/tối cho card |
| Horizontal ecosystem scroll | `HorizontalGallery` render cards từ `ecosystemModules`, sticky viewport, scroll progress→translate3d, resize recalc; homepage vẫn mount component này | `src/components/HorizontalGallery.tsx#L7-L106`, `src/data/ecosystem.ts#L1-L76`, `src/app/page.tsx#L62` | Prompt cinematic/ecosystem | **Implemented nhưng không dùng GSAP**; tính toán thuần browser events, scroll handler không throttle/RAF |
| Compatibility/orbit map | Orbit software map với SVG `motion.line`, central hub, mobile node grid; module/data vẫn tồn tại nhưng không còn import/mount tại home | `src/components/EcosystemMap.tsx#L7-L196`, `src/data/ecosystem.ts#L78-L174`; absence from `src/app/page.tsx` | Yêu cầu auth UX pass: bỏ riêng `section#tuong-thich` | **Đã gỡ khỏi homepage**; file component/data chưa xóa do có tham chiếu data ở phần khác |
| Interactive Finder | Component homepage hiện chỉ là headline/mô tả/CTA sang `/explore`; filter thực nằm ở Explore page | `src/components/InteractiveFinder.tsx#L3-L20`, `src/app/explore/page.tsx#L14-L160` | Yêu cầu marketplace discovery/filter | **Một phần**: Explore có query/category/software/price/sort và API fetch; finder homepage không chứa form filter |
| Deep dive / scrollytelling | Sticky split panel, progress từ section geometry, chọn active step theo `floor(progress * steps.length)`, ảnh và timeline đồng bộ | `src/components/AssetDeepDive.tsx#L14-L119`, dữ liệu `src/data/ecosystem.ts#L176-L198` | Cinematic storytelling | **Implemented**; không pin GSAP; scroll listener trực tiếp set state |
| Pricing / currency | Pricing fetch plans và membership/quota; VND price rendering, membership non-billing disclosure; currency VND/USD state có ở homepage/Explore/asset card | `src/app/pricing/page.tsx#L11-L147`, `src/app/page.tsx#L25-L38`, `src/app/explore/page.tsx#L32-L43`, `src/components/Header.tsx#L10-L12` | User request: pricing remains inspectable and payment unavailable | **Pricing inspectable; billing mocked/unavailable.** Trang pricing chưa có currency toggle hiển thị tương đương homepage |
| Asset modal / overlay | Framer Motion overlay, Escape close, body overflow lock, cart/wishlist actions, detail/meta | `src/components/AssetDetailPanel.tsx#L16-L213` | P0.2: add-to-cart, wishlist, toast feedback | **Implemented một phần**; không thấy focus trap/restore focus/`aria-modal`; cạnh tranh body-lock với FullMenu cần xác nhận |
| CSS / design tokens | Tailwind CSS 4 `@theme`, CSS custom properties obsidian/charcoal/ivory/titanium/indigo/cyan; font-display/font-sans | `src/app/globals.css#L9-L28` | Giữ cinematic visual identity | **Implemented**; không đúng names `--bg`, `--card`, `--indigo`, `--serif` đã mô tả trong prompt, token thực dùng tên `--color-*`, `--font-*` |
| Typography / fonts | Google Fonts Inter + Playfair Display; root `lang="vi"`; font URLs tải ngoài | `src/app/globals.css#L1`, `src/app/layout.tsx#L8-L26` | Vietnamese marketplace, editorial look | **Implemented cơ bản**; không thấy cấu hình subset tiếng Việt riêng hay kết quả contrast WCAG AA đã đo |
| Effects / glass | `backdrop-filter`, radial gradients, noise SVG data URL, hover tilts, transitions, sweep-like spotlight | `src/app/globals.css#L64-L148`, `src/components/AssetCard.tsx#L53-L105`, `src/components/ParallaxBackground.tsx#L38-L98` | Cinematic styling | **Implemented**; “borderflow/sweep border” chỉ có hiệu ứng gần nghĩa, không có utility tên borderflow |
| Responsive | Tailwind breakpoints `sm/md/xl/2xl`, `md:hidden` bottom bar, form widths/spacing; reduced-motion media rule | `src/app/globals.css#L150-L156`, `src/components/Header.tsx`, `src/components/MobileNav.tsx`, auth pages | Required browser sizes: 390×844, 430×932, 768×1024 | **Có assertion E2E**; không có breakpoint contract chính xác 1200/960/560px hay báo cáo WCAG/device profiling |
| Vanilla JS | Browser APIs (fetch, localStorage, requestAnimationFrame, IntersectionObserver, scroll/resize) nằm trong Client Components | `src/components/*`, `src/context/*`, `src/services/recentlyViewed.ts` | Prompt yêu cầu Vanilla JS tier | **Không có app vanilla-JS bundle riêng**; logic đã nằm trong TS/React |
| GSAP / ScrollTrigger | Không có dependency/import/reference; horizontal section và deep dive dùng geometry/DOM event thủ công | `package.json`, `src/components/HorizontalGallery.tsx`, `AssetDeepDive.tsx` | Prompt yêu cầu GSAP timeline/pinning/refresh | **Missing / không dùng** |
| Custom cursor | RAF lerp hai cursor, scale khi hover interactive, đọc `data-cursor`, bỏ trên touch devices | `src/components/CustomCursor.tsx#L8-L80`, `src/components/MagneticButton.tsx#L15-L59` | Cinematic interaction / mobile optimization | **Implemented**; liên tục chạy RAF trên desktop trong suốt vòng đời component |
| SVG | Inline SVG icon controls; `EcosystemMap` sinh các `motion.line` từ `softwareNodes`; Parallax có noise SVG mã hóa | `src/components/HeroSlider.tsx#L354-L371`, `src/components/EcosystemMap.tsx#L12-L65`, `src/components/ParallaxBackground.tsx#L88-L98` | SVG placeholder/generator | **SVG có dùng nhưng không thấy dynamic SVG placeholder generator** cho loại asset |
| State management | React `useState` component-level và contexts Auth/Cart/Wishlist/Toast; browser storage cho cart/recently-viewed/mock-auth | `src/context/AuthContext.tsx`, `CartContext.tsx`, `WishlistContext.tsx`, `ToastContext.tsx`; services | P0.2 and auth UX prompts | **Implemented**; không cài Redux Toolkit/Zustand; không cần thêm chỉ để theo roadmap nếu chưa có yêu cầu |
| TypeScript domain | Product, Creator, User, CartItem, Order, Entitlement, DownloadRecord, Membership/Plan, Category, Review, Coupon, PasswordResetToken, Article, ToastMessage | `src/types/index.ts#L1-L234` | Marketplace domain modeling, P2 backend | **Implemented nhưng chưa đồng nhất hoàn toàn**; không có các export tên `ResourceItem`, `UserRole`, `SellerAccess`, `LicenseType` riêng |
| API / Next backend | 34 API Route Handler files theo auth/catalog/order/admin/seller/coupon/download/membership/review/article | `src/app/api/**/route.ts` | P1/P2 backend foundation | **Implemented trên Next.js**; không có server Express/Fastify hoặc GraphQL layer độc lập |
| Server auth | scrypt password hash; `dv_session` HTTP-only, SameSite=Lax cookie 30 ngày; hashed reset token functions | `src/server/auth.ts#L5-L48`, `src/app/api/auth/**` | P1/P2 auth; auth brief yêu cầu giữ server auth | **Có server API**, nhưng JSON store chưa phải production identity DB/service |
| DEVELOPMENT mock auth | Một key `designvault:development-mock-auth`; localStorage users + current user id; normalized email, duplicate check, demo login, safe local returnTo | `src/services/developmentMockAuthAdapter.ts#L19-L152`, `src/context/AuthContext.tsx#L26-L97`, login/register pages | Auth UX brief được người dùng phê duyệt | **Implemented và tách mode theo `NODE_ENV === 'development'`**; password lưu plaintext localStorage nên chỉ an toàn như demo, tuyệt đối không production |
| Server persistence | JSON load/merge/save cho users/products/orders/wishlist/entitlement/download/quota/membership/category/review/coupon/creator/reset tokens | `src/server/store.ts#L14-L36`, `#L45-L46`, `#L112-L190`, store methods `#L191-L582` | Backend foundation; không thay DB trong auth brief | **JSON file-backed development implementation**; nếu deploy hiện trạng vẫn dùng file local, synchronous whole-file writes không có transaction/multi-process concurrency guarantees |
| PostgreSQL layer | 19 relational tables, FK/index/checks, review entitlement trigger, download/reset-token SQL functions; deterministic development seed | `database/schema.sql#L3-L469`, `database/seed-dev.sql`, `database/verify.sql`, `scripts/database.mjs`, `DATABASE_PHASE1.md` | Database Phase 1 prompt ngày 02-10 | **Foundation file present, app chưa kết nối.** PostgreSQL execution/connection không được xác nhận trong audit này |
| Node scripts / static build | `database.mjs` chạy psql/setup/seed/verify; `playwright-server.mjs` chạy Next dev; `http-smoke-check.ts` smoke endpoint | `scripts/database.mjs`, `scripts/playwright-server.mjs`, `scripts/http-smoke-check.ts`, `package.json` | DB Phase 1 / E2E prompts | **Có Node scripts cho test/DB; không thấy script dựng static HTML, bundle HTML hoàn chỉnh hoặc UMD** |
| Admin / seller | Admin resource page gọi API; review approve/reject; Seller products/sales pages và seller routes/uploads API | `src/components/AdminResourcePage.tsx`, `src/app/admin/**`, `src/app/seller/**`, `src/app/api/admin/**`, `api/seller/**` | P2 server domain, FE finalization | **Một phần**; admin article endpoint rỗng, product media/publish chưa đầy đủ, payout chưa triển khai |
| Test tooling | Playwright 1.63 config; 26 E2E, per-process artifact path, test data `.data-playwright`; tsc, eslint, Next build, HTTP smoke | `playwright.config.ts`, `e2e/frontend-freeze.spec.ts`, `scripts/http-smoke-check.ts`, `package.json` | E2E failure-fix loops/auth brief | **Implemented**; không có kết quả profiling/load/accessibility scanner tự động trong suite đã xem |

### Mã ví dụ thực tế đang chạy

**Tính scroll progress cho horizontal gallery** — code thủ công hiện tại, không phải GSAP:

```tsx
const { top, height } = sectionRef.current.getBoundingClientRect();
let progress = -top / (height - window.innerHeight);
progress = Math.max(0, Math.min(1, progress));
setScrollProgress(progress);
```

Nguồn: `src/components/HorizontalGallery.tsx#L19-L27`. `src/components/AssetDeepDive.tsx#L29-L44` dùng cùng dạng progress để chọn active step; không gọi `ScrollTrigger.refresh()`.

**Khóa scroll của modal** — implementation đang có:

```tsx
if (isOpen) {
  document.body.style.overflow = 'hidden';
} else {
  document.body.style.overflow = '';
}
return () => {
  document.body.style.overflow = '';
};
```

Nguồn: `src/components/AssetDetailPanel.tsx#L36-L45`; `src/components/FullMenu.tsx#L22-L35` lặp lại cơ chế tương tự. Cả hai cùng sửa một global property nên chưa bảo đảm composable khi overlay chồng lấp.

**SVG map** — hiện `src/components/EcosystemMap.tsx#L48-L63` lặp `nodesWithPositions` để render SVG edges:

```tsx
{nodesWithPositions.map((node) => {
  const isActive = activeNode === node.id;
  return (
    <motion.line
      key={`line-${node.id}`}
      x1={cx}
      y1={cy}
      x2={node.absoluteX}
      y2={node.absoluteY}
      stroke={isActive ? node.color : '#232328'}
    />
  );
})}
```

Đây là sơ đồ SVG React, không phải hàm sinh placeholder SVG cho từng `Product`. Với GSAP, không có snippet “sync/refresh” thực tế để trích dẫn: package/import/reference `gsap`/`ScrollTrigger` không được tìm thấy; progress đồng bộ đang dùng browser geometry như ví dụ đầu tiên.

## 3. Bản đồ yêu cầu kinh doanh → UX → code

| Nhu cầu | UX/UI hiện tại | Mã / thuật toán | Đánh giá |
| --- | --- | --- | --- |
| Khám phá kho | Homepage CTA sang Explore; tìm query, danh mục, phần mềm, gói, sort; product detail routes | `InteractiveFinder.tsx`, `app/explore/page.tsx`, `api/products/**`, `AssetCard.tsx` | **Implemented**; homepage finder không tự chứa bộ lọc |
| Hiển thị tài nguyên cao cấp | Featured cards, gridSpan, giá/format badges, quick detail | `FeaturedAssets.tsx`, `AssetCard.tsx`, `data/assets.ts` | **Implemented**; asset catalog là data seed/example, không xác nhận đầy đủ nguồn thương mại thật |
| Cart/checkout | Local cart + totals; checkout/order API; failed checkout/cart retention | `CartContext.tsx`, `app/cart`, `app/checkout`, `api/orders/**`, `server/store.ts` | **Một phần/đã test**; cart client storage, order persistence JSON; real gateway absent |
| Wishlist | Guest/member-aware UI; server API khi session server tồn tại | `WishlistContext.tsx`, `api/wishlist/**`, `RequireAuth.tsx` | **Implemented một phần**; DEVELOPMENT local mock user không có server session nên không có quyền server-only wishlist |
| Auth/onboarding | Visible labels, field validation, password rules, demo helper, error and returnTo, logout | `app/login`, `app/register`, `AuthPageShell`, `AuthContext`, `developmentMockAuthAdapter`, `server/auth.ts` | **Auth UX tested**; local mock is not production auth |
| Account/library/download | Orders, recently viewed, downloads/entitlements/quota UI/API | `app/account/**`, `api/entitlements/**`, `api/download/**`, `server/store.ts` | **Một phần**; local mock not backed by entitlement; file delivery is development implementation |
| Pricing/membership | Free/Pro/Studio plan cards, quotas, explicit unavailable billing text | `app/pricing/page.tsx`, `api/membership/**`, `UI_STRINGS` | **Inspect được; paid billing unavailable** |
| Seller monetization | Seller products, create/edit/sales routes and upload API | `app/seller/**`, `api/seller/**`, `server/storage.ts` | **Một phần**; payout, production private storage/signing and validated full workflow absent |
| Admin governance | Protected resource pages for products/categories/orders/users/reviews/coupons/membership; moderation API | `AdminResourcePage.tsx`, `app/admin/**`, `api/admin/**` | **Một phần**; article API/CRUD absent and media/publish workflow incomplete |
| Editorial content | Public list/detail route/data; admin articles route explicitly shows not implemented | `app/articles/**`, `data/stories.ts`, `AdminResourcePage.tsx` | **Public partially implemented; CMS missing** |
| Compatibility map | Orbit map source component/data remains, not mounted by home | `EcosystemMap.tsx`, `data/ecosystem.ts`, `app/page.tsx` | **Requested home section removed**; data can remain used by `HorizontalGallery`/`AssetDeepDive` |
| Accessibility/responsive | Auth field labels, errors, focus styling, menu/mobile controls; breakpoint viewport tests | auth pages, `Header`, `MobileNav`, `e2e/frontend-freeze.spec.ts` | **Partial**; no evidence of full WCAG audit, contrast measurements, focus trapping in modal/menu |

## 4. Mô hình dữ liệu và persistence

### TypeScript application model

`src/types/index.ts` khai báo 18 interface: `User`, `ProductPrice`, `ProductCreator`, `Product`, `CartItem`, `OrderItem`, `Order`, `Entitlement`, `DownloadRecord`, `Membership`, `MembershipPlan`, `Category`, `Review`, `CreatorProfile`, `Coupon`, `PasswordResetToken`, `Article`, `ToastMessage`. `Product` gom fields catalog/price/content/media/tags/software/status; `Order` chứa buyer/order totals; các domain commerce khác tách thành interface riêng.

**Chênh lệch đáng lưu ý:** type app không hiện có `ResourceItem`, enum/type `UserRole`, `SellerAccess` hay `LicenseType` riêng như yêu cầu dự kiến; role/license đang biểu diễn inline bằng string unions hoặc string. `User` còn có optional `password` trong interface dù `publicUser()` loại password trước khi trả client—cần thu hẹp type boundary khi refactor API contracts.

### PostgreSQL schema (foundation, chưa nối app)

`database/schema.sql` định nghĩa 19 bảng: `users`, `sessions`, `categories`, `creator_profiles`, `products`, `membership_plans`, `orders`, `order_items`, `payments`, `entitlements`, `download_quotas`, `downloads`, `memberships`, `wishlist_items`, `reviews`, `coupons`, `coupon_users`, `password_reset_tokens`, `articles`. Schema chuẩn hóa coupon allow-list, order items, creator/category references; dùng `timestamptz`, numeric cho VND/USD, FK/index/unique/check constraints. `download_quotas` là nguồn quota duy nhất dự kiến; trigger kiểm tra entitlement review; SQL functions khóa quota/reset-token trong transaction.

**Boundary hiện tại:** `src/server/store.ts` không import PostgreSQL client/driver; `scripts/database.mjs` chạy `psql` riêng biệt. README và `DATABASE_PHASE1.md` cũng nói rõ app vẫn dùng JSON. Không suy ra schema đã được apply lên DB chỉ vì SQL seed/verify tồn tại.

## 5. Cây thư mục source hiện tại

Tree dưới đây bao phủ mã ứng dụng/config/script/schema chính; bỏ qua generated/dependency/runtime data (`node_modules`, `.next*`, `.data*`, Playwright artifacts).

```text
designvault/
├── .env.example
├── AGENTS.md
├── ARCHITECTURE.md
├── AUDIT_REPORT.md
├── DATABASE_PHASE1.md
├── IMPLEMENTATION_PLAN.md
├── MASTER_TECHNICAL_AUDIT.md
├── QA_FINDINGS.md
├── QA_REPORT.md
├── README.md
├── package.json
├── package-lock.json
├── next.config.ts
├── playwright.config.ts
├── eslint.config.mjs
├── postcss.config.mjs
├── tsconfig.json
├── database/
│   ├── schema.sql
│   ├── seed-dev.sql
│   └── verify.sql
├── e2e/
│   └── frontend-freeze.spec.ts
├── scripts/
│   ├── database.mjs
│   ├── http-smoke-check.ts
│   └── playwright-server.mjs
└── src/
    ├── app/
    │   ├── layout.tsx, globals.css, page.tsx, loading.tsx, not-found.tsx, global-error.tsx, favicon.ico
    │   ├── account/{page,downloads/page,orders/page,recently-viewed/page,wishlist/page}.tsx
    │   ├── admin/{page,articles/page,categories/page,coupons/page,membership/page,orders/page,products/page,reviews/page,users/page}.tsx
    │   ├── api/
    │   │   ├── admin/{coupons,membership,orders,products,reviews,users}/route.ts
    │   │   ├── articles/{route.ts,[slug]/route.ts}
    │   │   ├── auth/{forgot-password,login,logout,me,register,reset-password}/route.ts
    │   │   ├── categories/route.ts, coupons/validate/route.ts, creators/{route.ts,[slug]/route.ts}
    │   │   ├── download/[productId]/route.ts, entitlements/{route.ts,[productId]/route.ts}
    │   │   ├── membership/{route.ts,plans/route.ts}, orders/{route.ts,[id]/route.ts}
    │   │   ├── products/{route.ts,[id]/route.ts}, reviews/route.ts
    │   │   ├── seller/products/{route.ts,[id]/route.ts}, seller/sales/route.ts, seller/uploads/route.ts
    │   │   └── wishlist/{route.ts,[productId]/route.ts}
    │   ├── articles/{page.tsx,[slug]/page.tsx}
    │   ├── cart/page.tsx, categories/{page.tsx,[slug]/page.tsx}
    │   ├── checkout/{page.tsx,success/page.tsx}, creators/[slug]/page.tsx
    │   ├── explore/{page.tsx,loading.tsx}, forgot-password/page.tsx
    │   ├── login/page.tsx, pricing/page.tsx, products/[id]/{page.tsx,ProductDetailClient.tsx,not-found.tsx}
    │   ├── register/page.tsx, reset-password/page.tsx, search/page.tsx
    │   └── seller/{page.tsx,products/page.tsx,products/new/page.tsx,products/[id]/page.tsx,sales/page.tsx}
    ├── components/
    │   ├── AdminResourcePage, AnimatedText, AssetCard, AssetDeepDive, AssetDetailPanel, AuthPageShell
    │   ├── CustomCursor, EcosystemMap, EditorialArticles, FeaturedAssets, FontTester, Footer, FullMenu
    │   ├── Header, HeroSlider, HorizontalGallery, InteractiveFinder, MagneticButton, MobileNav, PageStatus
    │   ├── ParallaxBackground, Preloader, RequireAuth, Statistics, Testimonials (all .tsx)
    ├── constants/{commerce,ui-strings}.ts
    ├── context/{AuthContext,CartContext,ToastContext,WishlistContext}.tsx
    ├── data/{assets,ecosystem,stories,testimonials}.ts
    ├── data-access/{catalog,http}.ts
    ├── server/{auth,storage,store}.ts
    ├── services/{authAdapter,developmentMockAuthAdapter,paymentProvider,recentlyViewed}.ts
    └── types/index.ts
```

## 6. Kế hoạch triển khai chủ đạo

Thứ tự ưu tiên dựa trên rủi ro và khoảng cách tới vận hành an toàn. Đây là roadmap, không phải cam kết rằng các hạng mục dưới đây đã chạy.

| Giai đoạn | Ưu tiên | Công việc | Điều kiện hoàn tất |
| --- | --- | --- | --- |
| 0 — Chốt trạng thái và hợp đồng | P0 | Cập nhật tài liệu để thống nhất auth mode; phân tách API DTO khỏi domain `User`; đánh dấu rõ trang/flow dùng DEVELOPMENT mock; quyết định scope prototype/static output thay vì giả định đã có. | Docs/UI/API naming đồng nhất; tests xác nhận DEVELOPMENT local auth không tạo server session; production path chỉ dùng server auth. |
| 1 — Hoàn thiện buyer prototype | P0 | Hoàn thiện finder/Explore/loading/empty/error states, pricing copy/currency expectation, focus/keyboard/mobile behavior, modal/menu overlay lock; kiểm tra card/action/link không dead-end. Giữ nguyên cinematic homepage và bỏ orbit map chỉ khỏi home theo phê duyệt. | Buyer routes có E2E theo happy/negative paths và viewport; keyboard/screen-reader/contrast audit có kết quả; không còn nav interception/scroll-lock race. |
| 1b — Seller/Admin preview | P1 | Seller create/edit/publish/media association; Admin resource mutation/status/error feedback; article CMS chỉ sau khi Article API/schema ownership quyết định; payout hiển thị rõ chưa hỗ trợ. | Mọi action có API contract và authorization test; UI không hiện nút giả/mock thành công. |
| 2 — Frontend/API contract | P1 | Chuẩn hóa request/response schemas; tách data access interface; hiện tại API đã có trong Next nên mở rộng contract thay vì dựng server mới; thêm contract/integration tests và pagination/filter limits. Không thêm Redux/Zustand nếu chưa chứng minh cần. | Error/status shape, auth principal và domain types có contract; tests kiểm tra quyền và business invariants. |
| 2b — PostgreSQL runtime migration | P1/P0 trước prod | Chọn driver, cấu hình local/dev/CI; triển khai repository adapter dùng schema; import/transform JSON có backup/rollback; transaction cho order/payment/coupon/entitlement/quota; chạy `db:setup`, seed, verify và app integration test. | App route không đọc JSON; migration/rollback rehearsed; relational integrity/atomicity và backup restore được kiểm chứng. |
| 3 — Backend/security | P0 trước người dùng thật | Password/session hardening và rotation; CSRF/rate-limit/login throttling; email delivery; payment provider thật + signature verification/webhooks/idempotency; private object storage + signed URLs/scan; audit events, logs, monitoring, secrets rotation, backup/restore. | Threat model/security review pass; no mock adapter in production; authorization, payment, download, upload, recovery, concurrency test pass. |
| 4 — Release gates | P1 | Lighthouse/perf budgets; WCAG 2.2 AA audit; browser console/network scan; cross-browser/device; load/concurrency tests; staging-to-prod runbook and rollback. | Metrics/budgets agreed, alerts active, deployment/restore rehearsal complete. |

### Khuyến nghị quyết định kiến trúc

1. **Không gọi project là static-first hiện tại:** route handlers, auth cookies, protected actions và server data yêu cầu runtime. Nếu cần marketing static site, tách phần đó như quyết định kiến trúc riêng; không biến toàn bộ commerce thành HTML export.
2. **Chọn một nguồn auth truth cho từng môi trường:** mock auth là demo-only, server auth là JSON-backed development server flow, PostgreSQL là chưa tích hợp. Xóa mâu thuẫn trong `ARCHITECTURE.md`, `README.md`, `AUDIT_REPORT.md`, `QA_REPORT.md` khi state tiếp tục thay đổi.
3. **Không thêm Redux/Zustand theo mặc định:** contexts hiện xử lý auth/cart/wishlist/toast. Trước khi thêm state library, xác định vấn đề cụ thể (cross-route cache, optimistic updates, server cache).
4. **Ưu tiên integrity/security trước polish:** JSON whole-file store không an toàn cho concurrent writers; Stripe class hiện tại chỉ trả response giả định và không thực hiện Stripe SDK/verification thật; upload MIME validation không thay thế malware/content validation; real file storage, email, billing, CSRF/rate limit và observability còn thiếu.

## 7. Kiểm chứng, giới hạn và tài liệu cần đồng bộ

### Kiểm thử được ghi nhận trước lần audit này

Theo kết quả hoàn tất auth task và `QA_REPORT.md`: `npx tsc --noEmit`, `npm run lint -- --quiet`, `npm run build`, full `npx playwright test e2e/frontend-freeze.spec.ts` **26/26**, và `npm run smoke:http` đều PASS. Build ghi nhận 2 cảnh báo Turbopack filesystem tracing từ `src/server/store.ts`. Smoke test dùng `BASE_URL` tới production server với `.data-playwright`; E2E dùng DEVELOPMENT server để exercise local mock auth. `.data/designvault.json` được ghi nhận không đổi. Các lệnh này không được chạy lại ngày 15-10 trong audit tài liệu này.

### Các giới hạn bằng chứng

- Không có Git metadata/commit graph trong checkout hiện tại; không thể tạo blame, line-by-line diff lịch sử hoặc xác định chính xác file nào được thay đổi ở từng phiên.
- “EditorVN screenshot”, “DesignHub static-first spec”, bản SuperPrompt gốc và bằng chứng bug duplicate ID/GSAP không hiện diện trong checkout/record được kiểm tra; các nội dung đó được đánh dấu **chưa xác minh**, không được trình bày như lịch sử đã xảy ra.
- Tên line anchors trong báo cáo trỏ tới source hiện tại; nếu code đổi, line number cần cập nhật.
- Kiểm toán này không thay thế security audit/pentest, PostgreSQL integration run, WCAG review hoặc load test.

### Đồng bộ tài liệu trước release

- `ARCHITECTURE.md` có mô tả auth mock “UI-only” và normal dev login/register server API; điều này mâu thuẫn với `AuthContext.tsx` hiện chọn development adapter cho cả login/register/demo trong `NODE_ENV=development`.
- `ARCHITECTURE.md` cũng liệt kê nhiều route/component cũ không tồn tại; dùng cây `src/` hiện tại làm source of truth.
- `AUDIT_REPORT.md`, `IMPLEMENTATION_PLAN.md`, `QA_REPORT.md` có thời điểm/coverage/status khác nhau; bản QA mới nhất được dùng cho test evidence nhưng không thay thế source verification.
- `README.md`, `DATABASE_PHASE1.md`, `ARCHITECTURE.md` đều ghi PostgreSQL chưa được wire vào app; phần này hiện đồng nhất.

## Phụ lục — traceability theo nhóm file

| Nhóm file | Tệp / phạm vi | Trách nhiệm chính |
| --- | --- | --- |
| App shell/home | `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` | Metadata, provider tree, theme, orchestration homepage/currency/modal |
| Cinematic components | `Preloader.tsx`, `HeroSlider.tsx`, `FeaturedAssets.tsx`, `HorizontalGallery.tsx`, `AssetDeepDive.tsx`, `EcosystemMap.tsx`, `ParallaxBackground.tsx`, `CustomCursor.tsx`, `AnimatedText.tsx`, `MagneticButton.tsx` | Hero and transitions, editorial/scroll effects, decorative/map UI |
| Marketplace components | `AssetCard.tsx`, `AssetDetailPanel.tsx`, `InteractiveFinder.tsx`, `Header.tsx`, `FullMenu.tsx`, `MobileNav.tsx`, `Footer.tsx`, `Statistics.tsx`, `EditorialArticles.tsx`, `FontTester.tsx`, `Testimonials.tsx` | Listing/action/navigation/brand/home content |
| Shared state | `src/context/AuthContext.tsx`, `CartContext.tsx`, `WishlistContext.tsx`, `ToastContext.tsx` | Auth, cart, server wishlist, notifications |
| Domain/data | `src/types/index.ts`, `src/data/assets.ts`, `ecosystem.ts`, `stories.ts`, `testimonials.ts`, `src/constants/*` | Domain contracts, seeded/product/editorial display data and business copy |
| Server/domain | `src/server/auth.ts`, `store.ts`, `storage.ts`; `src/data-access/*`; `src/services/*` | JSON persistence, auth/session, upload, catalog access, adapters |
| API | `src/app/api/**` (34 route modules) | Auth, products/categories/creators/articles, orders/checkout, wishlist, entitlements/downloads, seller/admin, membership/coupons/reviews |
| QA/operations | `e2e/frontend-freeze.spec.ts`, `playwright.config.ts`, `scripts/http-smoke-check.ts`, `scripts/playwright-server.mjs`, `scripts/database.mjs` | Browser flows, isolated test server/data, smoke checks and opt-in PostgreSQL foundation |
| Relational DB | `database/schema.sql`, `seed-dev.sql`, `verify.sql`, `DATABASE_PHASE1.md` | PostgreSQL schema/fixtures/verification only; not application runtime |
