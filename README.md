# DESIGNVAULT

DESIGNVAULT is a Vietnamese digital design-asset marketplace built with Next.js 16, React 19, TypeScript, and Tailwind CSS. The existing cinematic landing page remains the visual foundation; marketplace routes reuse its product model and components.

## Development

```bash
npm install
copy .env.example .env.local
npm run dev
```

The development server stores server-side data in `.data/designvault.json` (outside `public`). The file is created on first request and should not be committed. Set a long random `DESIGNVAULT_PASSWORD_SALT` (required) and development admin credentials in `.env.local`.

## Implemented server flows

- HTTP-only, expiring sessions: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- Product catalog and lookup APIs
- Authenticated wishlist persistence
- Server-recalculated orders with a payment-provider abstraction
- Entitlements, quota-checked protected download endpoint, and download records
- Admin product, order, and user-role APIs
- Membership plan discovery with an explicit development-only subscription limitation
- Category, seller ownership, review moderation, creator, coupon, and password-reset API foundations

## Feature status

- **IMPLEMENTED**: discovery, authentication, wishlist, server-authoritative orders, entitlement/quota checks, seller ownership checks, review eligibility/moderation APIs, coupon validation/redemption, one-time reset-token storage, creator lookup, and development upload validation.
- **PARTIALLY IMPLEMENTED**: admin CRUD UI, category hierarchy, seller media association UI, editorial CMS, creator metadata UI, membership presentation, and page-specific SEO coverage. Admin resource routes now consume the existing product/category/order/user/review/coupon/membership APIs; article CMS remains explicitly **CHƯA TRIỂN KHAI** because no article API exists.
- **IMPLEMENTED (frontend freeze tranche)**: public article detail routes, seller products/sales route coverage, recently-viewed account history, protected download feedback states, global loading/error/404 UI, and replacement of dead `href="#"` navigation.
- **MOCKED / DEVELOPMENT ONLY**: payment provider, local private storage, and free-plan membership activation.
- **NOT IMPLEMENTED**: paid recurring billing, payout processing, email delivery, and production object-storage delivery.

The payment provider and protected file response are development implementations. Upload validation and private local storage exist for development, but production deployment still requires a real payment gateway, private object storage with signed URLs, durable database, rate limiting, email delivery, and operational monitoring.

## Verification

```bash
npx tsc --noEmit
npm run build
npm run lint
```
