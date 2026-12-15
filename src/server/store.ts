import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { productsData } from '@/data/assets';
import type {
  AssetCategory,
  Category,
  Coupon,
  CreatorProfile,
  DownloadRecord,
  Entitlement,
  Membership,
  MembershipPlan,
  Order,
  PasswordResetToken,
  Product,
  Review,
  SellerApplication,
  User,
  ViolationReport,
} from '@/types';

interface Session { id: string; userId: string; expiresAt: string }
interface StoreData {
  users: User[];
  sessions: Session[];
  products: Product[];
  orders: Order[];
  wishlist: { userId: string; productId: string }[];
  entitlements: Entitlement[];
  downloads: DownloadRecord[];
  quotas: { userId: string; downloadLimit: number; downloadsUsed: number; resetAt: string }[];
  memberships: Membership[];
  membershipPlans: MembershipPlan[];
  categories: Category[];
  reviews: Review[];
  coupons: Coupon[];
  creatorProfiles: CreatorProfile[];
  passwordResetTokens: PasswordResetToken[];
  sellerApplications: SellerApplication[];
  violationReports: ViolationReport[];
}

const defaultMembershipPlans: MembershipPlan[] = [
  { id: 'free', name: 'Free', priceVnd: 0, priceUsd: 0, downloadLimit: 10, description: 'Kích hoạt dùng thử 10 tài nguyên miễn phí', active: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'pro', name: 'Pro', priceVnd: 99000, priceUsd: 4, downloadLimit: 50, description: 'Tải không giới hạn kho Icon vector, Font chữ độc quyền, Ảnh Stock 8K và File PSD Mockup chuyên nghiệp', active: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'studio', name: 'Studio', priceVnd: 299000, priceUsd: 12, downloadLimit: 200, description: 'Dành cho Agency, Studio và doanh nghiệp cần tài nguyên thương mại không giới hạn', active: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }
];

const dataDir = process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true' ? '.data-playwright' : '.data';
const dataFile = path.join(dataDir, 'designvault.json');
const getPasswordSalt = () => {
  const salt = process.env.DESIGNVAULT_PASSWORD_SALT;
  if (!salt) throw new Error('DESIGNVAULT_PASSWORD_SALT is required.');
  return salt;
};
const seedUser = (id: string, name: string, email: string, role: User['role'], password?: string): User => ({
  id, name, email, role, password: password ? crypto.scryptSync(password, getPasswordSalt(), 64).toString('hex') : undefined, downloadQuota: role === 'admin' ? 9999 : 10, downloadsUsed: 0, createdAt: '2026-01-01'
});

const seedCategories: Category[] = [
  { id: 'cat-icon', name: 'Icon', slug: 'icon', description: 'Bộ biểu tượng & Vector, SVG, PNG chất lượng cao', color: '#6366F1', sortOrder: 1, isActive: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'cat-font', name: 'Font & Typography', slug: 'font-typography', description: 'Phông chữ & Chữ nghệ thuật, Variable Font, Editorial Serif', color: '#F59E0B', sortOrder: 2, isActive: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'cat-stock', name: 'Stock Photos & Backgrounds', slug: 'stock-photos-backgrounds', description: 'Ảnh kho & Ảnh nền 8K siêu nét, texture nghệ thuật', color: '#06B6D4', sortOrder: 3, isActive: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'cat-mockups', name: 'Mockups', slug: 'mockups', description: 'Mẫu sản phẩm & Khung cảnh thiết bị, bao bì Smart Object PSD', color: '#10B981', sortOrder: 4, isActive: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  // Compatibility alias for e2e tests
  { id: 'cat-ui-kits', name: 'Icon', slug: 'ui-kits', description: 'Bộ biểu tượng & Vector hệ thống giao diện', color: '#8B5CF6', sortOrder: 5, isActive: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
];

const uniqueCreatorProfiles = (): CreatorProfile[] => {
  const map = new Map<string, CreatorProfile>();
  for (const product of productsData) {
    const name = product.creator.name;
    const slug = product.creator.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!map.has(name)) {
      map.set(name, {
        id: `creator-${slug}`,
        slug,
        name,
        handle: `@${slug}`,
        bio: 'Independent digital creator',
        avatar: product.creator.avatar,
        featured: product.featured,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      });
    }
  }
  return Array.from(map.values());
};

const initialData: StoreData = {
  users: [
    seedUser('usr-admin-01', 'Vault Administrator', process.env.DESIGNVAULT_ADMIN_EMAIL ?? 'admin@designvault.dev', 'admin', process.env.DESIGNVAULT_ADMIN_PASSWORD),
    seedUser('usr-demo-02', 'Demo Member', 'member@designvault.dev', 'member', process.env.DESIGNVAULT_DEMO_PASSWORD)
  ],
  sessions: [],
  products: [...productsData],
  orders: [],
  wishlist: [],
  entitlements: [],
  downloads: [],
  quotas: [{ userId: 'usr-admin-01', downloadLimit: 9999, downloadsUsed: 0, resetAt: '2027-01-01' }],
  memberships: [],
  membershipPlans: defaultMembershipPlans,
  categories: seedCategories,
  reviews: [],
  coupons: [
    { id: 'coupon-welcome', code: 'WELCOME10', type: 'percent', value: 10, description: 'Welcome discount for new buyers', minOrderValue: 0, maxDiscount: 200000, usageLimit: 100, usedCount: 0, active: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
    { id: 'coupon-vault', code: 'DESIGNVAULT', type: 'fixed', value: 150000, description: 'Storewide launch promo', minOrderValue: 500000, maxDiscount: 150000, usageLimit: 50, usedCount: 0, active: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }
  ],
  creatorProfiles: uniqueCreatorProfiles(),
  passwordResetTokens: [],
  sellerApplications: [],
  violationReports: []
};

function load(): StoreData {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  if (!existsSync(dataFile)) {
    writeFileSync(dataFile, JSON.stringify(initialData, null, 2));
    return structuredClone(initialData);
  }

  const stored = JSON.parse(readFileSync(dataFile, 'utf8')) as Partial<StoreData>;
  const merged: StoreData = { ...initialData, ...stored } as StoreData;
  merged.memberships = stored.memberships ?? initialData.memberships;
  merged.membershipPlans = stored.membershipPlans ?? initialData.membershipPlans;
  const storedCategories = stored.categories ?? [];
  const storedById = new Map(storedCategories.map((category) => [category.id, category]));
  merged.categories = [
    ...initialData.categories.map((category) => storedById.get(category.id) ?? category),
    ...storedCategories.filter((category) => !initialData.categories.some((seed) => seed.id === category.id))
  ];
  merged.reviews = stored.reviews ?? initialData.reviews;
  merged.coupons = stored.coupons ?? initialData.coupons;
  merged.creatorProfiles = stored.creatorProfiles ?? initialData.creatorProfiles;
  merged.passwordResetTokens = stored.passwordResetTokens ?? initialData.passwordResetTokens;
  merged.sellerApplications = stored.sellerApplications ?? initialData.sellerApplications;
  merged.violationReports = stored.violationReports ?? initialData.violationReports;
  return merged;
}

function save(data: StoreData) {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function nextQuotaResetAt(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

function ensureQuotaPeriod(data: StoreData, userId: string) {
  let quota = data.quotas.find((item) => item.userId === userId);
  if (!quota) {
    quota = { userId, downloadLimit: 10, downloadsUsed: 0, resetAt: nextQuotaResetAt() };
    data.quotas.push(quota);
    save(data);
    return quota;
  }

  const now = new Date();
  const nextResetAt = nextQuotaResetAt(now);
  const resetAt = new Date(quota.resetAt);
  let changed = false;
  if (Number.isNaN(resetAt.getTime()) || resetAt > new Date(nextResetAt)) {
    quota.resetAt = nextResetAt;
    changed = true;
  } else if (resetAt <= now) {
    quota.downloadsUsed = 0;
    quota.resetAt = nextResetAt;
    changed = true;
  }

  const membership = data.memberships
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (membership?.status === 'active' && membership.expiresAt && new Date(membership.expiresAt) <= now) {
    const freeLimit = data.membershipPlans.find((plan) => plan.id === 'free')?.downloadLimit ?? 10;
    if (quota.downloadLimit !== freeLimit) {
      quota.downloadLimit = freeLimit;
      changed = true;
    }
  }

  if (changed) save(data);
  return quota;
}

function id(prefix: string) { return `${prefix}-${crypto.randomUUID()}`; }
function normalizeCouponCode(value: string) { return value.trim().toUpperCase(); }
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export function publicUser(user: User): User {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

export const store = {
  getProducts() { return load().products; },
  getProduct(idOrSlug: string) { return load().products.find((product) => product.id === idOrSlug || product.slug === idOrSlug); },
  getUserByEmail(email: string) { const user = load().users.find((entry) => entry.email.toLowerCase() === email.toLowerCase()); return user; },
  getUser(id: string) { return load().users.find((user) => user.id === id); },
  publicUser,
  updateUserProfile(userId: string, updates: { name?: string; avatar?: string }) {
    const data=load();const user=data.users.find((item)=>item.id===userId);if(!user)return undefined;
    if(updates.name!==undefined)user.name=updates.name;
    if(updates.avatar!==undefined)user.avatar=updates.avatar;
    save(data);return publicUser(user);
  },
  createUser(input: Omit<User, 'id' | 'createdAt'>) {
    const data = load();
    const user = { ...input, id: id('usr'), createdAt: new Date().toISOString() };
    data.users.push(user);
    data.quotas.push({ userId: user.id, downloadLimit: 10, downloadsUsed: 0, resetAt: nextQuotaResetAt() });
    save(data);
    return publicUser(user);
  },
  createSession(userId: string) {
    const data = load();
    const session = { id: crypto.randomBytes(32).toString('hex'), userId, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString() };
    data.sessions = data.sessions.filter((item) => item.userId !== userId);
    data.sessions.push(session);
    save(data);
    return session;
  },
  getSession(sessionId: string) {
    const data = load();
    const session = data.sessions.find((item) => item.id === sessionId);
    if (!session || new Date(session.expiresAt) <= new Date()) return undefined;
    return session;
  },
  deleteSession(sessionId: string) {
    const data = load();
    data.sessions = data.sessions.filter((item) => item.id !== sessionId);
    save(data);
  },
  getWishlist(userId: string) {
    const data = load();
    return data.wishlist.filter((item) => item.userId === userId).map((item) => data.products.find((product) => product.id === item.productId)).filter((product): product is Product => Boolean(product));
  },
  addWishlist(userId: string, productId: string) {
    const data = load();
    if (!data.products.some((product) => product.id === productId)) return false;
    if (!data.wishlist.some((item) => item.userId === userId && item.productId === productId)) data.wishlist.push({ userId, productId });
    save(data);
    return true;
  },
  removeWishlist(userId: string, productId: string) {
    const data = load();
    data.wishlist = data.wishlist.filter((item) => !(item.userId === userId && item.productId === productId));
    save(data);
  },
  getOrders(userId: string) { return load().orders.filter((order) => order.userId === userId); },
  getAllOrders() { return load().orders; },
  getOrder(userId: string, orderId: string) { return load().orders.find((order) => order.userId === userId && order.id === orderId); },
  cancelPendingOrder(userId: string, orderId: string) {
    const data=load();const order=data.orders.find((item)=>item.userId===userId&&item.id===orderId&&item.status==='pending'&&item.paymentStatus==='pending');
    if(!order)return undefined;order.status='cancelled';order.paymentStatus='failed';save(data);return order;
  },
  createOrder(order: Order) {
    const data = load();
    const items = order.items.map((item) => {
      const product = data.products.find((entry) => entry.id === item.productId);
      return { ...item, sellerId: product?.sellerId ?? item.sellerId };
    });
    const nextOrder: Order = { ...order, items, createdAt: order.createdAt || new Date().toISOString() };
    data.orders.unshift(nextOrder);
    save(data);
    return nextOrder;
  },
  completeOrder(order: Order) {
    const data = load();
    let coupon: Coupon | undefined;
    if (order.couponCode) {
      const code = normalizeCouponCode(order.couponCode);
      coupon = data.coupons.find((item) => normalizeCouponCode(item.code) === code);
      if (!coupon || !coupon.active) return { error: 'invalid' as const };
      if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) return { error: 'expired' as const };
      if (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) return { error: 'limit' as const };
      if (coupon.allowedUserIds?.length && !coupon.allowedUserIds.includes(order.userId)) return { error: 'forbidden' as const };
      if ((coupon.minOrderValue ?? 0) > (order.subtotalVnd ?? 0)) return { error: 'minimum' as const };
      const baseDiscount = coupon.type === 'percent'
        ? Math.round(((order.subtotalVnd ?? 0) * coupon.value) / 100)
        : coupon.value;
      const discount = Math.max(0, coupon.maxDiscount ? Math.min(baseDiscount, coupon.maxDiscount) : baseDiscount);
      if (order.discountVnd !== discount || order.totalVnd !== Math.max(0, (order.subtotalVnd ?? 0) - discount)) {
        return { error: 'invalid' as const };
      }
      coupon.usedCount += 1;
      coupon.updatedAt = new Date().toISOString();
    }

    const items = order.items.map((item) => {
      const product = data.products.find((entry) => entry.id === item.productId);
      return { ...item, sellerId: product?.sellerId ?? item.sellerId };
    });
    const nextOrder: Order = { ...order, items, createdAt: order.createdAt || new Date().toISOString() };
    data.orders.unshift(nextOrder);
    for (const item of nextOrder.items) {
      if (data.entitlements.some((entry) => entry.userId === nextOrder.userId && entry.productId === item.productId)) continue;
      data.entitlements.push({
        id: id('ent'),
        userId: nextOrder.userId,
        productId: item.productId,
        orderId: nextOrder.id,
        source: 'order',
        sourceId: nextOrder.id,
        grantedAt: new Date().toISOString(),
        status: 'active',
      });
    }
    save(data);
    return { order: nextOrder };
  },
  getEntitlements(userId: string) { return load().entitlements.filter((item) => item.userId === userId); },
  hasEntitlement(userId: string, productId: string) { return load().entitlements.some((item) => item.userId === userId && item.productId === productId && item.status === 'active'); },
  grantEntitlement(input: Omit<Entitlement, 'id' | 'grantedAt'>) {
    const data = load();
    const existing = data.entitlements.find((item) => item.userId === input.userId && item.productId === input.productId);
    if (existing) return existing;
    const item = { ...input, id: id('ent'), grantedAt: new Date().toISOString() };
    data.entitlements.push(item);
    save(data);
    return item;
  },
  recordDownload(userId: string, productId: string) {
    const data = load();
    const hasEntitlement = data.entitlements.some((item) => item.userId === userId && item.productId === productId && item.status === 'active');
    const quota = ensureQuotaPeriod(data, userId);
    if (!hasEntitlement || quota.downloadsUsed >= quota.downloadLimit) {
      save(data);
      return undefined;
    }
    quota.downloadsUsed += 1;
    const record = { id: id('download'), userId, productId, downloadedAt: new Date().toISOString() };
    data.downloads.push(record);
    save(data);
    return record;
  },
  getDownloadHistory(userId: string) {
    return load().downloads
      .filter((item) => item.userId === userId)
      .sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt))
      .slice(0, 50);
  },
  getQuota(userId: string) {
    const data = load();
    return ensureQuotaPeriod(data, userId);
  },
  getMembership(userId: string) { return load().memberships.filter((item) => item.userId === userId).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0]; },
  subscribeMembership(userId: string, plan: Membership['plan']) {
    const data = load();
    data.memberships = data.memberships.filter((item) => item.userId !== userId);
    const membership: Membership = { id: id('membership'), userId, plan, status: 'active', startedAt: new Date().toISOString() };
    data.memberships.push(membership);
    save(data);
    return membership;
  },
  getMembershipPlans() { return load().membershipPlans; },
  getMembershipPlan(idValue: string) { return load().membershipPlans.find((plan) => plan.id === idValue); },
  getUserMembershipPlan(userId: string) {
    const membership = this.getMembership(userId);
    return membership?.status === 'active' && (!membership.expiresAt || new Date(membership.expiresAt) > new Date())
      ? membership.plan
      : 'free';
  },
  setUserMembershipPlan(userId: string, planId: MembershipPlan['id'] | string) {
    const data = load();
    const plan = data.membershipPlans.find((item) => item.id === planId) ?? data.membershipPlans.find((item) => item.id === 'free');
    if (!plan) return undefined;
    data.memberships = data.memberships.filter((item) => item.userId !== userId);
    const membership: Membership = { id: id('membership'), userId, plan: plan.id, status: 'active', startedAt: new Date().toISOString() };
    data.memberships.push(membership);
    save(data);
    return membership;
  },
  createMembershipPlan(plan: MembershipPlan) {
    const data = load();
    const entry = { ...plan, updatedAt: new Date().toISOString() };
    data.membershipPlans = [...data.membershipPlans.filter((item) => item.id !== plan.id), entry];
    save(data);
    return entry;
  },
  updateProduct(idValue: string, updates: Partial<Product>) {
    const data = load();
    const index = data.products.findIndex((product) => product.id === idValue);
    if (index < 0) return undefined;
    data.products[index] = { ...data.products[index], ...updates, updatedAt: new Date().toISOString() };
    save(data);
    return data.products[index];
  },
  createProduct(product: Product) {
    const data = load();
    data.products.unshift(product);
    save(data);
    return product;
  },
  getUsers() { return load().users.map(publicUser); },
  updateUserRole(userId: string, role: User['role']) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    if (!user) return undefined;
    user.role = role;
    save(data);
    return publicUser(user);
  },
  deleteProduct(idValue: string) {
    const data = load();
    data.products = data.products.filter((product) => product.id !== idValue);
    save(data);
  },
  getCategories() { return load().categories; },
  createCategory(input: Pick<Category, 'name' | 'description' | 'color' | 'sortOrder' | 'isActive' | 'parentId' | 'thumbnail'>) {
    const data = load();
    const name = input.name.trim();
    if (!name) throw new Error('Category name is required');
    const category: Category = { id: id('cat'), name, slug: slugify(name), description: input.description?.trim() ?? '', parentId: input.parentId, thumbnail: input.thumbnail, color: input.color ?? '#A78BFA', sortOrder: input.sortOrder ?? data.categories.length + 1, isActive: input.isActive ?? true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    data.categories.push(category);
    save(data);
    return category;
  },
  updateCategory(idValue: string, updates: Partial<Category>) {
    const data = load();
    const index = data.categories.findIndex((category) => category.id === idValue || category.slug === idValue);
    if (index < 0) return undefined;
    data.categories[index] = { ...data.categories[index], ...updates, updatedAt: new Date().toISOString() };
    if (updates.name) data.categories[index].slug = slugify(updates.name);
    save(data);
    return data.categories[index];
  },
  deleteCategory(idValue: string) {
    const data = load();
    const before = data.categories.length;
    data.categories = data.categories.filter((category) => category.id !== idValue && category.slug !== idValue);
    save(data);
    return data.categories.length < before;
  },
  getSellerProducts(userId: string) { return load().products.filter((product) => product.sellerId === userId || product.creator.id === userId); },
  createSellerProduct(userId: string, productInput: Partial<Product> & Pick<Product, 'title' | 'description' | 'category'>) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    const title = productInput.title?.trim() ?? 'Untitled product';
    const description = productInput.description?.trim() ?? '';
    const idValue = id('prod');
    const product: Product = {
      id: idValue,
      slug: productInput.slug ?? (slugify(title) || idValue),
      title,
      tagline: productInput.tagline ?? (description.slice(0, 80) || 'Marketplace product'),
      description,
      category: (productInput.category as AssetCategory) ?? 'Icon',
      categoryId: productInput.categoryId,
      categoryTag: productInput.categoryTag,
      subcategory: productInput.subcategory,
      creator: { name: productInput.creator?.name ?? user?.name ?? 'Seller', avatar: productInput.creator?.avatar ?? user?.avatar ?? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80', id: userId, slug: productInput.creator?.slug ?? slugify(productInput.creator?.name ?? user?.name ?? 'seller') },
      price: productInput.price ?? { vnd: '0', usd: '0', rawVnd: 0, rawUsd: 0 },
      originalPrice: productInput.originalPrice,
      isFree: productInput.isFree ?? false,
      priceModel: productInput.priceModel ?? 'pro',
      thumbnail: productInput.thumbnail ?? 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=1200&q=80',
      gallery: productInput.gallery ?? [],
      previewVideo: productInput.previewVideo,
      tags: productInput.tags ?? [],
      formats: productInput.formats ?? ['ZIP'],
      software: productInput.software ?? [],
      fileSize: productInput.fileSize ?? 'N/A',
      version: productInput.version ?? '1.0.0',
      license: productInput.license ?? 'Commercial Use',
      rating: productInput.rating ?? 0,
      reviewCount: productInput.reviewCount ?? 0,
      downloads: productInput.downloads ?? 0,
      featured: productInput.featured ?? false,
      trending: productInput.trending ?? false,
      downloadUrl: productInput.downloadUrl ?? `/downloads/${idValue}.zip`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sellerId: userId,
      status: productInput.status ?? 'draft'
    };
    data.products.unshift(product);
    save(data);
    return product;
  },
  getSellerSales(userId: string) {
    const data = load();
    return data.orders
      .flatMap((order) => order.items
        .filter((item) => item.sellerId === userId || data.products.some((product) => product.id === item.productId && product.sellerId === userId))
        .map((item, index) => {
          const quantity = item.quantity ?? 1;
          return {
            id: `${order.id}:${item.productId}:${index}`,
            orderId: order.id,
            productId: item.productId,
            title: item.title,
            quantity,
            amountVnd: item.priceVnd * quantity,
            amountUsd: item.priceUsd * quantity,
            status: order.status,
            paymentStatus: order.paymentStatus ?? (order.status === 'completed' ? 'paid' : 'pending'),
            currency: order.currency?.toUpperCase() ?? 'VND',
            createdAt: order.createdAt,
          };
        }));
  },
  getReviews(productId?: string) { const data = load(); return productId ? data.reviews.filter((review) => review.productId === productId) : data.reviews; },
  createReview(userId: string, input: Pick<Review, 'productId' | 'rating' | 'comment'> & { userName?: string; userAvatar?: string }) {
    const data = load();
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new Error('Rating must be an integer from 1 to 5');
    if (typeof input.comment !== 'string' || !input.comment.trim()) throw new Error('Review comment is required');
    const product = data.products.find((item) => item.id === input.productId);
    if (!product) throw new Error('Product not found');
    if (!this.hasEntitlement(userId, input.productId)) throw new Error('User does not have entitlement for this product');
    if (data.reviews.some((item) => item.userId === userId && item.productId === input.productId)) throw new Error('Duplicate review');
    const user = data.users.find((entry) => entry.id === userId);
    const review: Review = { id: id('review'), productId: input.productId, userId, userName: input.userName ?? user?.name ?? 'Customer', userAvatar: input.userAvatar ?? user?.avatar, rating: input.rating, comment: input.comment.trim(), status: 'pending', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    data.reviews.push(review);
    save(data);
    return review;
  },
  moderateReview(reviewId: string, status: Review['status'], moderatedBy?: string, moderationNote?: string) {
    const data = load();
    const review = data.reviews.find((item) => item.id === reviewId);
    if (!review) return undefined;
    review.status = status;
    review.updatedAt = new Date().toISOString();
    if (moderatedBy) review.moderatedBy = moderatedBy;
    if (moderationNote) review.moderationNote = moderationNote;
    save(data);
    return review;
  },
  getCreatorProfiles() { return load().creatorProfiles; },
  getCreatorProfile(slugOrName: string) { const profile = load().creatorProfiles.find((item) => item.slug === slugOrName || item.name === slugOrName || item.handle === slugOrName || item.id === slugOrName); return profile ?? undefined; },
  getCreatorProducts(slugOrName: string) { const profile = this.getCreatorProfile(slugOrName); if (!profile) return []; return load().products.filter((product) => product.creator.slug === profile.slug || product.creator.name === profile.name || product.creator.id === profile.id); },
  getCoupons() { return load().coupons; },
  getActiveCoupons() { const now = Date.now(); return load().coupons.filter((coupon) => coupon.active && (!coupon.expiresAt || new Date(coupon.expiresAt).getTime() > now)); },
  inspectCoupon(code: string, userId?: string, subtotal?: number) {
    const data = load();
    const normalized = normalizeCouponCode(code);
    const coupon = data.coupons.find((item) => normalizeCouponCode(item.code) === normalized);
    if (!coupon) return { coupon: undefined, reason: 'invalid' as const };
    if (!coupon.active) return { coupon: undefined, reason: 'inactive' as const };
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) return { coupon: undefined, reason: 'expired' as const };
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return { coupon: undefined, reason: 'limit' as const };
    if (userId && coupon.allowedUserIds && coupon.allowedUserIds.length > 0 && !coupon.allowedUserIds.includes(userId)) return { coupon: undefined, reason: 'forbidden' as const };
    if (typeof subtotal === 'number' && (coupon.minOrderValue ?? 0) > subtotal) return { coupon: undefined, reason: 'minimum' as const };
    return { coupon, reason: undefined };
  },
  validateCoupon(code: string, userId?: string) {
    return this.inspectCoupon(code, userId).coupon;
  },
  applyCoupon(code: string, subtotal: number, userId?: string) {
    const coupon = this.validateCoupon(code, userId);
    if (!coupon) return { applied: false as const, coupon: undefined, discount: 0 };
    const discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
    const cappedDiscount = coupon.maxDiscount ? Math.min(discount, coupon.maxDiscount) : discount;
    return { applied: true as const, coupon, discount: Math.max(0, cappedDiscount) };
  },
  redeemCoupon(code: string, userId?: string) {
    const data = load();
    const normalized = normalizeCouponCode(code);
    const coupon = data.coupons.find((item) => normalizeCouponCode(item.code) === normalized);
    if (!coupon || !coupon.active || (coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) || (userId && coupon.allowedUserIds?.length && !coupon.allowedUserIds.includes(userId))) return false;
    coupon.usedCount += 1;
    coupon.updatedAt = new Date().toISOString();
    save(data);
    return true;
  },
  createCoupon(input: Omit<Coupon, 'id' | 'usedCount' | 'createdAt' | 'updatedAt'> & { usedCount?: number }) {
    const data = load();
    const code = normalizeCouponCode(input.code);
    const coupon: Coupon = { id: id('coupon'), code, type: input.type, value: input.value, description: input.description, minOrderValue: input.minOrderValue, maxDiscount: input.maxDiscount, usageLimit: input.usageLimit, usedCount: input.usedCount ?? 0, active: input.active ?? true, expiresAt: input.expiresAt, allowedUserIds: input.allowedUserIds, createdBy: input.createdBy, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    data.coupons.push(coupon);
    save(data);
    return coupon;
  },
  updateCoupon(idValue: string, updates: Partial<Coupon>) {
    const data = load();
    const index = data.coupons.findIndex((coupon) => coupon.id === idValue || normalizeCouponCode(coupon.code) === normalizeCouponCode(String(idValue)));
    if (index < 0) return undefined;
    const next = { ...data.coupons[index], ...updates, updatedAt: new Date().toISOString() };
    if (updates.code) next.code = normalizeCouponCode(updates.code);
    data.coupons[index] = next;
    save(data);
    return next;
  },
  deleteCoupon(idValue: string) {
    const data = load();
    const before = data.coupons.length;
    data.coupons = data.coupons.filter((coupon) => coupon.id !== idValue && normalizeCouponCode(coupon.code) !== normalizeCouponCode(idValue));
    save(data);
    return data.coupons.length < before;
  },
  getPasswordResetTokens() { return load().passwordResetTokens; },
  createPasswordResetToken(userId: string) {
    const data = load();
    const rawToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const token: PasswordResetToken = { id: id('reset'), userId, tokenHash, expiresAt, createdAt: new Date().toISOString() };
    data.passwordResetTokens = data.passwordResetTokens.filter((entry) => entry.userId !== userId);
    data.passwordResetTokens.push(token);
    save(data);
    return rawToken;
  },
  consumePasswordResetToken(rawToken: string) {
    const data = load();
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const token = data.passwordResetTokens.find((entry) => entry.tokenHash === tokenHash && (!entry.usedAt) && new Date(entry.expiresAt) > new Date());
    if (!token) return undefined;
    token.usedAt = new Date().toISOString();
    save(data);
    return token;
  },
  setUserPassword(userId: string, password: string) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    if (!user) return undefined;
    user.password = password;
    save(data);
    return publicUser(user);
  },
  lockUser(userId: string, reason: string) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    if (!user) return undefined;
    user.isLocked = true;
    user.lockReason = reason;
    user.lockedAt = new Date().toISOString();
    data.sessions = data.sessions.filter((session) => session.userId !== userId);
    save(data);
    return publicUser(user);
  },
  unlockUser(userId: string) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    if (!user) return undefined;
    user.isLocked = false;
    delete user.lockReason;
    delete user.lockedAt;
    save(data);
    return publicUser(user);
  },
  getSellerApplications() {
    return load().sellerApplications;
  },
  submitSellerApplication(userId: string, input: { specialty: string; portfolioUrl?: string; bio?: string }) {
    const data = load();
    const user = data.users.find((item) => item.id === userId);
    if (!user) throw new Error('User not found');
    const existing = data.sellerApplications.find((app) => app.userId === userId && app.status === 'pending');
    if (existing) return existing;
    const application: SellerApplication = {
      id: id('seller-app'),
      userId,
      userName: user.name,
      userEmail: user.email,
      specialty: input.specialty,
      portfolioUrl: input.portfolioUrl,
      bio: input.bio,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    data.sellerApplications.push(application);
    save(data);
    return application;
  },
  reviewSellerApplication(applicationId: string, status: 'approved' | 'rejected', reviewerId: string, rejectionReason?: string) {
    const data = load();
    const app = data.sellerApplications.find((item) => item.id === applicationId);
    if (!app) return undefined;
    app.status = status;
    app.reviewedBy = reviewerId;
    app.reviewedAt = new Date().toISOString();
    if (status === 'rejected' && rejectionReason) {
      app.rejectionReason = rejectionReason;
    }
    if (status === 'approved') {
      const user = data.users.find((item) => item.id === app.userId);
      if (user && user.role !== 'admin') {
        user.role = 'seller';
      }
    }
    save(data);
    return app;
  },
  getViolationReports() {
    return load().violationReports;
  },
  createViolationReport(reporterUserId: string, reporterEmail: string, input: { targetType: 'product' | 'review' | 'user'; targetId: string; targetTitle?: string; reason: string; details?: string }) {
    const data = load();
    const report: ViolationReport = {
      id: id('report'),
      reporterUserId,
      reporterEmail,
      targetType: input.targetType,
      targetId: input.targetId,
      targetTitle: input.targetTitle,
      reason: input.reason,
      details: input.details,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    data.violationReports.push(report);
    save(data);
    return report;
  },
  resolveViolationReport(reportId: string, status: 'resolved' | 'dismissed', resolverId: string, resolutionNote?: string) {
    const data = load();
    const report = data.violationReports.find((item) => item.id === reportId);
    if (!report) return undefined;
    report.status = status;
    report.resolvedBy = resolverId;
    report.resolutionNote = resolutionNote;
    report.resolvedAt = new Date().toISOString();
    save(data);
    return report;
  },
  moderateProduct(productId: string, status: 'published' | 'rejected', reason?: string) {
    const data = load();
    const product = data.products.find((item) => item.id === productId);
    if (!product) return undefined;
    product.status = status;
    product.updatedAt = new Date().toISOString();
    if (status === 'rejected') {
      product.rejectionReason = reason ?? 'Không đạt tiêu chuẩn kiểm duyệt chất lượng';
    } else {
      delete product.rejectionReason;
    }
    save(data);
    return product;
  },
  getCreatorProductLookup(slugOrName: string) { return { creator: this.getCreatorProfile(slugOrName), products: this.getCreatorProducts(slugOrName) }; }
};
