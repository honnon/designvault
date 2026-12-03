import { articles as articleSeed } from '@/data/stories';
import { store } from '@/server/store';
import type { Article, Order, Product } from '@/types';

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

export function getCatalogCreators() {
  return store.getCreatorProfiles();
}

export function getCatalogCreator(slugOrName: string) {
  return store.getCreatorProfile(slugOrName);
}


export function filterCatalogProducts(params: {
  query?: string | null;
  category?: string | null;
  software?: string | null;
  free?: string | null;
  priceModel?: string | null;
  featured?: string | null;
  sort?: string | null;
}): Product[] {
  let products = publishedProducts();
  const query = params.query?.toLowerCase().trim();
  const categoryParam = params.category?.trim();
  const software = params.software?.trim();

  if (query) {
    products = products.filter((item) =>
      `${item.title} ${item.description} ${item.tagline} ${item.tags.join(' ')} ${item.category} ${item.creator.name} ${item.software.join(' ')}`
        .toLowerCase()
        .includes(query)
    );
  }

  if (categoryParam && categoryParam !== 'Tất cả') {
    const categories = store.getCategories();
    const match = categories.find((item) => item.slug === categoryParam || item.name === categoryParam);
    products = products.filter((item) =>
      item.category === categoryParam ||
      item.subcategory === categoryParam ||
      item.categoryTag === categoryParam ||
      (match && (item.category === match.name || item.category === match.slug))
    );
  }

  if (software && software !== 'Tất cả') {
    products = products.filter((item) => item.software.includes(software));
  }

  if (params.free === 'true') products = products.filter((item) => item.isFree);
  if (params.free === 'false') products = products.filter((item) => !item.isFree);
  if (params.priceModel && params.priceModel !== 'all') {
    if (params.priceModel === 'pro') {
      products = products.filter((item) => item.priceModel === 'pro' || item.priceModel === 'premium');
    } else {
      products = products.filter((item) => item.priceModel === params.priceModel);
    }
  }
  if (params.featured === 'true') products = products.filter((item) => item.featured);

  const sort = params.sort ?? 'featured';
  products.sort((a, b) => {
    if (sort === 'popular' || sort === 'trending') return b.downloads - a.downloads;
    if (sort === 'rating') return b.rating - a.rating;
    if (sort === 'newest') return b.createdAt.localeCompare(a.createdAt);
    if (sort === 'price-low') return (a.price.rawVnd ?? 0) - (b.price.rawVnd ?? 0);
    if (sort === 'price-high') return (b.price.rawVnd ?? 0) - (a.price.rawVnd ?? 0);
    return Number(b.featured) - Number(a.featured);
  });

  return products;
}
