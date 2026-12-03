import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { COUPON_ERROR_MESSAGE } from '@/constants/commerce';
import { getCatalogProduct, toPublicOrder } from '@/data-access/catalog';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { MockPaymentProvider } from '@/services/paymentProvider';
import type { Order, Product } from '@/types';

export async function GET() {
  const user = await currentUser();
  return user
    ? NextResponse.json({ orders: store.getOrders(user.id).map(toPublicOrder) })
    : NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const productIds = Array.isArray(body?.productIds) ? body.productIds : [];
  if (!productIds.length || productIds.some((id: unknown) => typeof id !== 'string')) {
    return NextResponse.json({ error: 'Giỏ hàng không hợp lệ.' }, { status: 422 });
  }

  const quantities = new Map<string, number>();
  for (const productId of productIds as string[]) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + 1);
  }

  const products = Array.from(quantities.keys())
    .map((productId) => getCatalogProduct(productId))
    .filter((product): product is Product => Boolean(product));
  if (products.length !== quantities.size) {
    return NextResponse.json({ error: 'Không tìm thấy sản phẩm trong giỏ hàng.' }, { status: 404 });
  }

  const subtotalVnd = products.reduce((sum, product) => sum + (product.price.rawVnd ?? 0) * (quantities.get(product.id) ?? 0), 0);
  const subtotalUsd = products.reduce((sum, product) => sum + (product.price.rawUsd ?? 0) * (quantities.get(product.id) ?? 0), 0);
  const couponCode = typeof body?.couponCode === 'string' ? body.couponCode.trim() : '';
  const couponResult = couponCode ? store.inspectCoupon(couponCode, user.id, subtotalVnd) : undefined;
  if (couponResult && (!couponResult.coupon || couponResult.reason)) {
    const reason = couponResult.reason ?? 'invalid';
    return NextResponse.json({ error: COUPON_ERROR_MESSAGE[reason] ?? COUPON_ERROR_MESSAGE.invalid, reason }, { status: 422 });
  }

  const coupon = couponResult?.coupon;
  const discountVnd = coupon ? store.applyCoupon(coupon.code, subtotalVnd, user.id).discount : 0;
  const totalVnd = Math.max(0, subtotalVnd - discountVnd);
  const paymentMethod = typeof body?.paymentMethod === 'string' ? body.paymentMethod : 'mock-card';
  const payment = await new MockPaymentProvider().processPayment({
    orderId: `pending-${Date.now()}`,
    amount: totalVnd,
    currency: 'vnd',
    paymentMethod,
    customerEmail: user.email,
  });
  if (!payment.success) return NextResponse.json({ error: payment.message }, { status: 402 });

  const order: Order = {
    id: `ORD-${randomUUID()}`,
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    items: products.map((product) => ({
      productId: product.id,
      quantity: quantities.get(product.id) ?? 1,
      title: product.title,
      thumbnail: product.thumbnail,
      priceVnd: product.price.rawVnd ?? 0,
      priceUsd: product.price.rawUsd ?? 0,
      license: product.license,
      downloadUrl: product.downloadUrl ?? '',
      sellerId: product.sellerId,
    })),
    totalVnd,
    totalUsd: Math.max(0, subtotalUsd - subtotalUsd * discountVnd / Math.max(1, subtotalVnd)),
    currency: 'vnd',
    paymentMethod,
    status: 'completed',
    paymentStatus: 'paid',
    subtotalVnd,
    subtotalUsd,
    discountVnd,
    discountUsd: coupon
      ? coupon.type === 'percent'
        ? Math.round((subtotalUsd * coupon.value) / 100)
        : subtotalUsd * discountVnd / Math.max(1, subtotalVnd)
      : 0,
    couponCode: coupon?.code,
    createdAt: new Date().toISOString(),
  };

  const result = store.completeOrder(order);
  if (!result.order) {
    const reason = result.error ?? 'invalid';
    return NextResponse.json({ error: COUPON_ERROR_MESSAGE[reason] ?? COUPON_ERROR_MESSAGE.invalid, reason }, { status: 409 });
  }
  return NextResponse.json({ order: toPublicOrder(result.order) }, { status: 201 });
}
