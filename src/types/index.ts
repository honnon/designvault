export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'visitor' | 'member' | 'seller' | 'user' | 'admin';
  avatar?: string;
  downloadQuota: number;
  downloadsUsed: number;
  createdAt: string;
  password?: string;
  authMode?: 'development-mock';
  isLocked?: boolean;
  lockReason?: string;
  lockedAt?: string;
}

export interface ProductPrice {
  vnd: string;
  usd: string;
  rawVnd?: number;
  rawUsd?: number;
}

export interface ProductCreator {
  name: string;
  avatar: string;
  id?: string;
  slug?: string;
  handle?: string;
}

export type AssetCategory = 'Icon' | 'Font & Typography' | 'Stock Photos & Backgrounds' | 'Mockups';
export type AssetFormat = 'SVG' | 'PNG' | 'OTF' | 'TTF' | 'WOFF2' | 'JPG' | 'WebP' | 'PSD' | 'FIGMA';
export type SoftwareCompat = 'Figma' | 'Adobe Photoshop' | 'Adobe Illustrator' | 'Web Standard';

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: AssetCategory;
  categoryId?: string;
  categoryTag?: string;
  subcategory?: string;
  creator: ProductCreator;
  price: ProductPrice;
  originalPrice?: ProductPrice;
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
  downloadUrl?: string;
  createdAt: string;
  updatedAt: string;
  sellerId?: string;
  status?: 'draft' | 'pending' | 'published' | 'rejected' | 'archived';
  rejectionReason?: string;

  // Domain-specific preview fields
  fontSampleText?: string;
  fontFamilyName?: string;
  iconCount?: number;
  svgVectorCode?: string;
  psdLayersCount?: number;
  resolution?: string;
  dimensions?: string;
  colorPalette?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  quantity?: number;
  title: string;
  thumbnail: string;
  priceVnd: number;
  priceUsd: number;
  license: string;
  downloadUrl: string;
  sellerId?: string;
}

export interface PaymentSummary {
  id: string;
  provider: string;
  amountVnd?: number;
  amountUsd?: number;
  currency: 'vnd' | 'usd';
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  createdAt: string;
}

export interface Order {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  items: OrderItem[];
  totalVnd: number;
  totalUsd: number;
  currency: 'vnd' | 'usd';
  paymentMethod: string;
  status: 'completed' | 'pending' | 'failed' | 'cancelled' | 'refunded';
  paymentStatus?: 'paid' | 'pending' | 'failed' | 'refunded';
  subtotalVnd?: number;
  subtotalUsd?: number;
  discountVnd?: number;
  discountUsd?: number;
  couponCode?: string;
  type?: 'cart' | 'membership';
  planId?: string;
  payments?: PaymentSummary[];
  createdAt: string;
}

export interface SellerApplication {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  portfolioUrl?: string;
  specialty: string;
  bio?: string;
  fullName?: string | null;
  nationalId?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountHolder?: string | null;
  termsAcceptedAt?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface ViolationReport {
  id: string;
  reporterUserId: string;
  reporterEmail: string;
  targetType: 'product' | 'review' | 'user';
  targetId: string;
  targetTitle?: string;
  reason: string;
  details?: string;
  status: 'pending' | 'resolved' | 'dismissed';
  resolvedBy?: string;
  resolutionNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface Entitlement {
  id: string;
  userId: string;
  productId: string;
  source: 'order' | 'free';
  sourceId?: string;
  orderId?: string;
  grantedAt: string;
  status: 'active' | 'revoked';
}

export interface DownloadRecord {
  id: string;
  userId: string;
  productId: string;
  downloadedAt: string;
}

export interface Membership {
  id: string;
  userId: string;
  plan: 'free' | 'pro' | 'studio';
  status: 'active' | 'cancelled';
  startedAt: string;
  expiresAt?: string;
}

export interface MembershipPlan {
  id: 'free' | 'pro' | 'studio';
  name: string;
  priceVnd: number;
  priceUsd: number;
  billingInterval?: 'month' | 'year' | 'lifetime';
  downloadLimit: number;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  parentId?: string;
  thumbnail?: string;
  color?: string;
  sortOrder?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  moderatedBy?: string;
  moderationNote?: string;
}

export interface CreatorProfile {
  id: string;
  slug: string;
  name: string;
  handle: string;
  bio: string;
  avatar: string;
  location?: string;
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  description?: string;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  allowedUserIds?: string[];
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt?: string;
  createdAt: string;
}

export interface Article {
  id: string;
  title: string;
  category: string;
  readTime: string;
  image: string;
  excerpt: string;
  content?: string;
  author?: {
    name: string;
    avatar: string;
  };
  date: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}



