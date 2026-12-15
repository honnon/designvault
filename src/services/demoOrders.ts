import type { CartItem, Order, OrderItem, User } from '@/types';

const STORAGE_KEY = 'designvault:demo-orders:v1';
export const DEMO_DOWNLOAD_URL = '/demo-assets/designvault-demo-pack.zip';

type DemoOrderInput = {
  user: User;
  cart: CartItem[];
  subtotalVnd: number;
  subtotalUsd: number;
  totalVnd: number;
  totalUsd: number;
  couponCode?: string;
};

function readAll(): Order[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is Order => {
      if (!value || typeof value !== 'object') return false;
      const order = value as Order;
      return typeof order.id === 'string'
        && typeof order.userId === 'string'
        && typeof order.userEmail === 'string'
        && typeof order.createdAt === 'string'
        && typeof order.totalVnd === 'number'
        && Array.isArray(order.items)
        && order.items.every((item) => item && typeof item.productId === 'string'
          && typeof item.title === 'string'
          && item.downloadUrl === DEMO_DOWNLOAD_URL);
    });
  } catch {
    return [];
  }
}

function writeAll(orders: Order[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    return true;
  } catch {
    return false;
  }
}

export function isDemoOrder(order: Pick<Order, 'id'>): boolean {
  return order.id.startsWith('DV-DEMO-');
}

export function getDemoOrders(userId: string): Order[] {
  return readAll()
    .filter((order) => order.userId === userId && isDemoOrder(order))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

export function getDemoOrder(orderId: string, userId: string): Order | undefined {
  return getDemoOrders(userId).find((order) => order.id === orderId);
}

export function createDemoOrder(input: DemoOrderInput): Order {
  const now = new Date().toISOString();
  const items: OrderItem[] = input.cart.map(({ product, quantity }) => ({
    productId: product.id,
    quantity,
    title: product.title,
    thumbnail: product.thumbnail,
    priceVnd: product.price.rawVnd ?? 0,
    priceUsd: product.price.rawUsd ?? 0,
    license: product.license,
    downloadUrl: DEMO_DOWNLOAD_URL,
    sellerId: product.sellerId,
  }));

  return {
    id: `DV-DEMO-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`,
    userId: input.user.id,
    userEmail: input.user.email,
    userName: input.user.name,
    items,
    totalVnd: input.totalVnd,
    totalUsd: input.totalUsd,
    currency: 'vnd',
    paymentMethod: 'Thanh toán mô phỏng',
    status: 'pending',
    paymentStatus: 'pending',
    subtotalVnd: input.subtotalVnd,
    subtotalUsd: input.subtotalUsd,
    discountVnd: Math.max(0, input.subtotalVnd - input.totalVnd),
    discountUsd: Math.max(0, input.subtotalUsd - input.totalUsd),
    couponCode: input.couponCode,
    type: 'cart',
    createdAt: now,
  };
}

export function saveDemoOrder(order: Order): boolean {
  const existing = readAll().filter((saved) => saved.id !== order.id);
  return writeAll([order, ...existing]);
}

export function updateDemoOrder(
  orderId: string,
  userId: string,
  status: 'pending' | 'completed' | 'failed' | 'cancelled',
): Order | undefined {
  const orders = readAll();
  const index = orders.findIndex((order) => order.id === orderId && order.userId === userId && isDemoOrder(order));
  if (index < 0) return undefined;

  const paymentStatus: Order['paymentStatus'] = status === 'completed' ? 'paid' : status === 'pending' ? 'pending' : 'failed';
  const updated = { ...orders[index], status, paymentStatus };
  orders[index] = updated;
  if (!writeAll(orders)) return undefined;
  return updated;
}
