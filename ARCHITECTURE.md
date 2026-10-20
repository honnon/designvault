# ARCHITECTURE.md — DESIGNVAULT Full-Stack Architecture

## Current implementation status

The source of truth is the code under `src/`. Server route handlers use `src/server/store.ts`, a server-only JSON persistence adapter at `.data/designvault.json`. Client cart state remains local to the browser, while checkout sends product IDs to the server; the server resolves products and recalculates totals before creating an order. Sessions are represented by expiring HTTP-only `dv_session` cookies.

The payment provider, membership subscription charge, and download file response are deliberately development adapters. Do not treat them as production security or payment integrations.

The browser-local authentication mock is enabled only when `NODE_ENV` is `development` and keeps its users/session under the `designvault:development-mock-auth` localStorage key. The demo helper is UI-only; normal development login and registration also use the existing server auth API so its protected data routes continue to work. Production builds use the existing server API adapter, whose JSON-backed store is not a production authentication service. Playwright sets `DESIGNVAULT_DATA_DIR` to `.data-playwright`, separate from the canonical `.data` store.

## P3 hardening status

Seller mutations are checked against `sellerId`, order and entitlement reads are scoped by the authenticated user, admin APIs check the session role, coupon discounts are recalculated server-side, reviews require active entitlement, and password-reset tokens are hashed, expiring, and one-time. Uploads are type/size validated and stored under `.data/private`, never under `public`; production must replace this with private object storage and signed URLs.

## 1. Directory Structure

```
src/
├── app/
│   ├── layout.tsx                # Root layout with Providers (Auth, Cart, Wishlist, Toast)
│   ├── globals.css               # Design system tokens & Tailwind v4
│   ├── page.tsx                  # Home Page (Landing page presentation)
│   ├── explore/page.tsx          # Full Product Catalog with Filter & Search
│   ├── search/page.tsx           # Search Results Page with query params
│   ├── categories/
│   │   ├── page.tsx              # Categories Overview
│   │   └── [slug]/page.tsx       # Category Detail Page
│   ├── products/
│   │   └── [id]/page.tsx         # Product Detail Page
│   ├── pricing/page.tsx          # Pricing & Download Quota Plans
│   ├── articles/
│   │   ├── page.tsx              # Articles List
│   │   └── [id]/page.tsx         # Article Detail
│   ├── support/page.tsx          # Customer Support & FAQ
│   ├── about/page.tsx            # Brand Story & Mission
│   ├── legal/page.tsx            # Terms & Commercial License Page
│   ├── cart/page.tsx             # Shopping Cart Page
│   ├── checkout/page.tsx         # Checkout & Order Placement Flow
│   ├── login/page.tsx            # Login Page
│   ├── register/page.tsx         # Register Page
│   ├── forgot-password/page.tsx  # Password Recovery Page
│   ├── account/                  # Protected User Account Dashboard
│   │   ├── page.tsx              # Account Overview
│   │   ├── profile/page.tsx      # User Profile Edit
│   │   ├── orders/page.tsx       # Order History
│   │   ├── library/page.tsx      # Purchased Asset Library
│   │   ├── wishlist/page.tsx     # Saved Assets
│   │   └── settings/page.tsx     # Security & Account Settings
│   ├── admin/                    # Admin Panel
│   │   ├── page.tsx              # Admin Dashboard Stats
│   │   ├── products/page.tsx     # Product Management (CRUD)
│   │   ├── orders/page.tsx       # Order Management
│   │   └── users/page.tsx        # User Management
│   ├── not-found.tsx             # Premium 404 Page
│   └── api/                      # Backend REST API Routes
│       ├── auth/                 # login, register, me, logout
│       ├── products/             # GET, POST, PUT, DELETE products
│       ├── categories/           # GET categories
│       ├── cart/                 # Cart validation API
│       ├── orders/               # Create order, GET user orders, GET all orders
│       ├── wishlist/             # Toggle wishlist API
│       ├── download/             # Protected download token verifier
│       └── admin/                # Admin statistics API
├── components/
│   ├── ui/                       # Reusable UI primitives (Button, Input, Modal, Toast, Badge, Skeleton)
│   ├── layout/                   # Header, Footer, FullMenu, MobileNav, Breadcrumb
│   ├── home/                     # HeroSlider, FeaturedAssets, HorizontalGallery, InteractiveFinder, etc.
│   ├── product/                  # ProductCard, ProductGrid, ProductGallery, ProductReviews, QuickPreviewModal
│   ├── cart/                     # CartDrawer, CartItem, OrderSummary
│   └── admin/                    # AdminSidebar, ProductForm, OrderTable, UserTable
├── context/
│   ├── AuthContext.tsx           # Authentication State Provider
│   ├── CartContext.tsx           # Cart Management & LocalStorage Sync Provider
│   ├── WishlistContext.tsx       # Wishlist Persisted Provider
│   └── ToastContext.tsx          # Global Toast Notifications Provider
├── services/
│   ├── db.ts                     # In-Memory & LocalStorage Data Persistence Engine
│   ├── paymentProvider.ts        # Payment Gateway Abstraction (Development Mock & Production Interface)
│   └── downloadProtection.ts     # Entitlement Verification Service
├── data/
│   ├── assets.ts                 # Enriched Master Asset Catalog
│   ├── ecosystem.ts              # Compatibility & Step data
│   ├── stories.ts                # Articles Data
│   └── testimonials.ts           # Customer Reviews
└── types/
    └── index.ts                  # Master TypeScript Domain Models
```

## 2. Core Domain Models

```typescript
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatar?: string;
  downloadQuota: number; // Remaining free/tier downloads
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: string;
  subcategory?: string;
  creator: {
    name: string;
    avatar: string;
  };
  price: {
    vnd: string;
    usd: string;
    rawVnd: number;
    rawUsd: number;
  };
  originalPrice?: {
    vnd: string;
    usd: string;
  };
  isFree: boolean;
  priceModel: 'free' | 'pro' | 'premium';
  thumbnail: string;
  gallery: string[];
  previewVideo?: string;
  tags: string[];
  formats: string[];
  software: string[];
  fileSize: string;
  version: string;
  license: string;
  rating: number;
  reviewCount: number;
  downloads: number;
  featured: boolean;
  trending: boolean;
  gridSpan?: 'normal' | 'tall' | 'wide';
  downloadUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productTitle: string;
  productThumbnail: string;
  priceVnd: number;
  priceUsd: number;
  license: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalVnd: number;
  totalUsd: number;
  currency: 'vnd' | 'usd';
  paymentMethod: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  date: string;
}
```

## 3. Data Flow Architecture

```
User Action -> Component Event -> Context Provider / API Call -> Data Service -> Storage (LocalStorage/DB) -> State Update -> Toast Feedback -> UI Re-render
```

- **Protected Routes**: `/account/*`, `/checkout`, `/admin/*` verify session token from `AuthContext`. Unauthenticated users are gracefully redirected with state preserved.
- **Payment Gateway Abstraction**: `PaymentProvider` class handles simulated checkout in `DEVELOPMENT` mode and prepares clean interface hooks for real payment gateways (Stripe/PayPal/Momo) in `PRODUCTION`.
- **Download Protection Flow**:
  1. User clicks Download on Product or Library page.
  2. Frontend sends request to `/api/download?productId=...`.
  3. API checks user session and entitlement in Order Database.
  4. If verified, API issues a secure temporary download token or file stream.
