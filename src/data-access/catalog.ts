import { articles as articleSeed } from '@/data/stories';
import { store } from '@/server/store';
import { isSupabaseConfigured, supabaseSelect } from '@/server/supabase-rest';
import type { Article, Order, Product } from '@/types';
import type { Category, CreatorProfile } from '@/types';

export type PublicProduct = Omit<Product, 'downloadUrl'> & {
  downloadUrl?: never;
  downloadProtected: true;
  media: {
    kind: 'preview';
    thumbnail: string;
    gallery: string[];
    previewVideo?: string;
  };
};

export function toPublicProduct(product: Product): PublicProduct {
  const { downloadUrl: _downloadUrl, ...safe } = product;
  return {
    ...safe,
    downloadProtected: true,
    media: {
      kind: 'preview',
      thumbnail: product.thumbnail,
      gallery: product.gallery ?? [],
      previewVideo: product.previewVideo,
    },
  };
}

export function toPublicOrder(order: Order) {
  return {
    ...order,
    items: order.items.map(({ downloadUrl: _downloadUrl, ...item }) => ({
      ...item,
      downloadProtected: true,
    })),
  };
}

export function publishedProducts(): Product[] {
  return store.getProducts().filter((item) => item.status !== 'draft' && item.status !== 'archived');
}

export function getCatalogProduct(idOrSlug: string): Product | undefined {
  const product = store.getProduct(idOrSlug);
  if (!product || product.status === 'draft' || product.status === 'archived') return undefined;
  return product;
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  return publishedProducts()
    .filter((item) => item.id !== product.id && item.category === product.category)
    .slice(0, limit);
}

export function getArticles(): Article[] {
  return articleSeed;
}

export function getArticle(idOrSlug: string): Article | undefined {
  return articleSeed.find((item) => item.id === idOrSlug);
}

export function getCatalogCategories() {
  return store.getCategories().filter((cat) => cat.isActive);
}

type SupabaseCategory = {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string;
  thumbnail_url: string | null;
  color: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SupabaseProduct = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category_id: string;
  category_tag: string | null;
  subcategory: string | null;
  creator_profile_id: string;
  seller_id?: string | null;
  price_vnd: number | string;
  price_usd: number | string;
  original_price_vnd: number | string | null;
  original_price_usd: number | string | null;
  is_free: boolean;
  price_model: string;
  thumbnail_url: string;
  gallery_urls: string[];
  preview_video_url: string | null;
  tags: string[];
  formats: string[];
  software: string[];
  file_size_text: string;
  version: string;
  license: string;
  rating: number | string;
  review_count: number;
  download_count: number | string;
  featured: boolean;
  trending: boolean;
  grid_span: string | null;
  status: string;
  font_sample_text: string | null;
  font_family_name: string | null;
  icon_count: number | null;
  svg_vector_code: string | null;
  psd_layers_count: number | null;
  resolution: string | null;
  dimensions: string | null;
  color_palette: string[];
  created_at: string;
  updated_at: string;
  categories: { name: string; slug: string } | { name: string; slug: string }[] | null;
  creator_profiles: { id: string; slug: string; name: string; handle: string; avatar_url: string } | { id: string; slug: string; name: string; handle: string; avatar_url: string }[] | null;
};

type SupabaseArticle = {
  id: string;
  slug: string;
  title: string;
  category: string;
  read_time: string;
  image_url: string;
  excerpt: string;
  content: string | null;
  published_at: string;
};

type SupabaseCreator = {
  id: string;
  slug: string;
  name: string;
  handle: string;
  bio: string;
  avatar_url: string;
  location: string | null;
  featured: boolean;
  created_at: string;
  updated_at: string;
};

const categoryColumns = 'id,parent_id,name,slug,description,thumbnail_url,color,sort_order,is_active,created_at,updated_at';
const productColumns = [
  'id', 'slug', 'title', 'tagline', 'description', 'category_id', 'category_tag', 'subcategory',
  'creator_profile_id', 'price_vnd', 'price_usd', 'original_price_vnd', 'original_price_usd',
  'is_free', 'price_model', 'thumbnail_url', 'gallery_urls', 'preview_video_url', 'tags', 'formats',
  'software', 'file_size_text', 'version', 'license', 'rating', 'review_count', 'download_count',
  'featured', 'trending', 'grid_span', 'status', 'font_sample_text', 'font_family_name',
  'icon_count', 'svg_vector_code', 'psd_layers_count', 'resolution', 'dimensions', 'color_palette',
  'created_at', 'updated_at',
  'categories(name,slug)', 'creator_profiles(id,slug,name,handle,avatar_url)',
].join(',');
const articleColumns = 'id,slug,title,category,read_time,image_url,excerpt,content,published_at';

const localCatalogFallbackCodes = new Set([
  'EAI_AGAIN',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENETUNREACH',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT',
]);
let didWarnAboutLocalCatalogFallback = false;

function isDevelopmentNetworkFailure(error: unknown): boolean {
  if (process.env.NODE_ENV !== 'development') return false;

  let current: unknown = error;
  for (let depth = 0; depth < 4 && current && typeof current === 'object'; depth += 1) {
    const candidate = current as { cause?: unknown; code?: unknown; message?: unknown; name?: unknown };
    if (typeof candidate.code === 'string' && localCatalogFallbackCodes.has(candidate.code)) return true;
    if (candidate.cause) {
      current = candidate.cause;
      continue;
    }
    return candidate.name === 'TypeError' && typeof candidate.message === 'string' && /fetch failed|network/i.test(candidate.message);
  }
  return false;
}

function shouldUseLocalCatalogFallback(error: unknown): boolean {
  if (!isDevelopmentNetworkFailure(error)) return false;
  if (!didWarnAboutLocalCatalogFallback) {
    console.warn('[catalog] Supabase is unreachable; using the local JSON catalog in development only.');
    didWarnAboutLocalCatalogFallback = true;
  }
  return true;
}

function mapCategory(row: SupabaseCategory): Category {
  return {
    id: row.id,
    parentId: row.parent_id ?? undefined,
    name: row.name,
    slug: row.slug,
    description: row.description,
    thumbnail: row.thumbnail_url ?? undefined,
    color: row.color ?? undefined,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSupabaseProduct(row: SupabaseProduct): Product {
  const category = Array.isArray(row.categories) ? row.categories[0] : row.categories;
  const creator = Array.isArray(row.creator_profiles) ? row.creator_profiles[0] : row.creator_profiles;
  const vnd = Number(row.price_vnd);
  const usd = Number(row.price_usd);
  const originalVnd = row.original_price_vnd === null ? undefined : Number(row.original_price_vnd);
  const originalUsd = row.original_price_usd === null ? undefined : Number(row.original_price_usd);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    category: (category?.name ?? row.category_tag ?? 'Icon') as Product['category'],
    categoryId: row.category_id,
    categoryTag: row.category_tag ?? undefined,
    subcategory: row.subcategory ?? undefined,
    creator: {
      id: creator?.id,
      slug: creator?.slug,
      handle: creator?.handle,
      name: creator?.name ?? 'DESIGNVAULT',
      avatar: creator?.avatar_url ?? '',
    },
    price: { vnd: vnd.toLocaleString('vi-VN'), usd: usd.toFixed(2), rawVnd: vnd, rawUsd: usd },
    originalPrice: originalVnd === undefined || originalUsd === undefined
      ? undefined
      : { vnd: originalVnd.toLocaleString('vi-VN'), usd: originalUsd.toFixed(2), rawVnd: originalVnd, rawUsd: originalUsd },
    isFree: row.is_free,
    priceModel: row.price_model as Product['priceModel'],
    thumbnail: row.thumbnail_url,
    gallery: row.gallery_urls ?? [],
    previewVideo: row.preview_video_url ?? undefined,
    tags: row.tags ?? [],
    formats: row.formats ?? [],
    software: row.software ?? [],
    fileSize: row.file_size_text,
    version: row.version,
    license: row.license,
    rating: Number(row.rating),
    reviewCount: row.review_count,
    downloads: Number(row.download_count),
    featured: row.featured,
    trending: row.trending,
    gridSpan: row.grid_span as Product['gridSpan'],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sellerId: row.seller_id ?? undefined,
    status: row.status as Product['status'],
    fontSampleText: row.font_sample_text ?? undefined,
    fontFamilyName: row.font_family_name ?? undefined,
    iconCount: row.icon_count ?? undefined,
    svgVectorCode: row.svg_vector_code ?? undefined,
    psdLayersCount: row.psd_layers_count ?? undefined,
    resolution: row.resolution ?? undefined,
    dimensions: row.dimensions ?? undefined,
    colorPalette: row.color_palette ?? [],
  };
}

function mapSupabaseArticle(row: SupabaseArticle): Article {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    readTime: row.read_time,
    image: row.image_url,
    excerpt: row.excerpt,
    date: new Date(row.published_at).toLocaleDateString('vi-VN', { year: 'numeric', month: 'short', day: 'numeric' }),
    content: row.content ?? undefined,
  };
}

function matchesProductFilters(products: Product[], categories: Category[], params: {
  query?: string | null;
  category?: string | null;
  subcategory?: string | null;
  software?: string | null;
  free?: string | null;
  priceModel?: string | null;
  featured?: string | null;
  sort?: string | null;
}): Product[] {
  let filtered = [...products];
  const query = params.query?.toLowerCase().trim();
  const categoryParam = params.category?.trim();
  const subcategoryParam = params.subcategory?.trim();
  const software = params.software?.trim();

  if (query) {
    filtered = filtered.filter((item) =>
      `${item.title} ${item.description} ${item.tagline} ${item.tags.join(' ')} ${item.category} ${item.creator.name} ${item.software.join(' ')}`
        .toLowerCase()
        .includes(query)
    );
  }
  if (categoryParam && categoryParam !== 'Tất cả') {
    const match = categories.find((item) => item.slug === categoryParam || item.name === categoryParam);
    filtered = filtered.filter((item) =>
      item.category === categoryParam || item.subcategory === categoryParam || item.categoryTag === categoryParam
      || (match && (item.category === match.name || item.category === match.slug))
    );
  }
  if (subcategoryParam) {
    const normalizeSlug = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    filtered = filtered.filter((item) => normalizeSlug(item.subcategory ?? item.categoryTag ?? '') === subcategoryParam);
  }
  if (software && software !== 'Tất cả') filtered = filtered.filter((item) => item.software.includes(software));
  if (params.free === 'true') filtered = filtered.filter((item) => item.isFree);
  if (params.free === 'false') filtered = filtered.filter((item) => !item.isFree);
  if (params.priceModel && params.priceModel !== 'all') {
    filtered = params.priceModel === 'pro'
      ? filtered.filter((item) => item.priceModel === 'pro' || item.priceModel === 'premium')
      : filtered.filter((item) => item.priceModel === params.priceModel);
  }
  if (params.featured === 'true') filtered = filtered.filter((item) => item.featured);

  const sort = params.sort ?? 'featured';
  filtered.sort((a, b) => {
    if (sort === 'popular' || sort === 'trending') return b.downloads - a.downloads;
    if (sort === 'rating') return b.rating - a.rating;
    if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
    if (sort === 'price-low') return (a.price.rawVnd ?? 0) - (b.price.rawVnd ?? 0);
    if (sort === 'price-high') return (b.price.rawVnd ?? 0) - (a.price.rawVnd ?? 0);
    return Number(b.featured) - Number(a.featured);
  });
  return filtered;
}

export async function listPublicCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return getCatalogCategories();
  const query = new URLSearchParams({ select: categoryColumns, is_active: 'eq.true', order: 'sort_order.asc' });
  try {
    return (await supabaseSelect<SupabaseCategory>('categories', query)).map(mapCategory);
  } catch (error) {
    if (shouldUseLocalCatalogFallback(error)) return getCatalogCategories();
    throw error;
  }
}

function mapCreator(row: SupabaseCreator): CreatorProfile {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    handle: row.handle,
    bio: row.bio,
    avatar: row.avatar_url,
    location: row.location ?? undefined,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublicCreators(): Promise<CreatorProfile[]> {
  if (!isSupabaseConfigured()) return getCatalogCreators();
  const query = new URLSearchParams({
    select: 'id,slug,name,handle,bio,avatar_url,location,featured,created_at,updated_at',
    order: 'name.asc',
  });
  return (await supabaseSelect<SupabaseCreator>('creator_profiles', query)).map(mapCreator);
}

export async function findPublicCreator(slug: string): Promise<CreatorProfile | undefined> {
  if (!isSupabaseConfigured()) return getCatalogCreator(slug);
  if (!safeIdOrSlug(slug)) return undefined;
  const query = new URLSearchParams({
    select: 'id,slug,name,handle,bio,avatar_url,location,featured,created_at,updated_at',
    slug: `eq.${slug}`,
    limit: '1',
  });
  const rows = await supabaseSelect<SupabaseCreator>('creator_profiles', query);
  return rows[0] ? mapCreator(rows[0]) : undefined;
}

export async function listPublicProducts(params: Parameters<typeof filterCatalogProducts>[0] = {}): Promise<Product[]> {
  if (!isSupabaseConfigured()) return filterCatalogProducts(params);
  const query = new URLSearchParams({
    select: productColumns,
    status: 'eq.published',
    order: 'created_at.desc',
    limit: '500',
  });
  try {
    const [rows, categories] = await Promise.all([
      supabaseSelect<SupabaseProduct>('products', query),
      listPublicCategories(),
    ]);
    return matchesProductFilters(rows.map(mapSupabaseProduct), categories, params);
  } catch (error) {
    if (shouldUseLocalCatalogFallback(error)) return filterCatalogProducts(params);
    throw error;
  }
}

function safeIdOrSlug(value: string): boolean {
  return /^[a-zA-Z0-9_-]{1,160}$/.test(value);
}

export async function findPublicProduct(idOrSlug: string): Promise<Product | undefined> {
  if (!isSupabaseConfigured()) return getCatalogProduct(idOrSlug);
  if (!safeIdOrSlug(idOrSlug)) return undefined;
  const query = new URLSearchParams({
    select: productColumns,
    or: `(id.eq.${idOrSlug},slug.eq.${idOrSlug})`,
    status: 'eq.published',
    limit: '1',
  });
  const rows = await supabaseSelect<SupabaseProduct>('products', query);
  return rows[0] ? mapSupabaseProduct(rows[0]) : undefined;
}

export async function listPublicRelatedProducts(product: Product, limit = 3): Promise<Product[]> {
  const products = await listPublicProducts({ sort: 'featured' });
  return products.filter((item) => item.id !== product.id && item.category === product.category).slice(0, limit);
}

export async function listPublicArticles(): Promise<Article[]> {
  if (!isSupabaseConfigured()) return getArticles();
  const query = new URLSearchParams({ select: articleColumns, status: 'eq.published', order: 'published_at.desc', limit: '100' });
  return (await supabaseSelect<SupabaseArticle>('articles', query)).map(mapSupabaseArticle);
}

export async function findPublicArticle(idOrSlug: string): Promise<Article | undefined> {
  if (!isSupabaseConfigured()) return getArticle(idOrSlug);
  if (!safeIdOrSlug(idOrSlug)) return undefined;
  const query = new URLSearchParams({
    select: articleColumns,
    or: `(id.eq.${idOrSlug},slug.eq.${idOrSlug})`,
    status: 'eq.published',
    limit: '1',
  });
  const rows = await supabaseSelect<SupabaseArticle>('articles', query);
  return rows[0] ? mapSupabaseArticle(rows[0]) : undefined;
}

export function getCatalogCreators() {
  return store.getCreatorProfiles();
}

export function getCatalogCreator(slugOrName: string) {
  return store.getCreatorProfile(slugOrName);
}


export function filterCatalogProducts(params: {
  query?: string | null;
  category?: string | null;
  subcategory?: string | null;
  software?: string | null;
  free?: string | null;
  priceModel?: string | null;
  featured?: string | null;
  sort?: string | null;
}): Product[] {
  return matchesProductFilters(publishedProducts(), store.getCategories(), params);
}
