import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { COUPON_ERROR_MESSAGE } from '@/constants/commerce';
import { getCatalogProduct, toPublicOrder } from '@/data-access/catalog';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import type { Order, Product } from '@/types';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { toPaymentSummaries } from '@/server/payment-summary';

export async function GET() {
  const user = await currentUser();
  if (user && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('orders').select('*,order_items(id,product_id,quantity,title_snapshot,thumbnail_url_snapshot,unit_price_vnd,unit_price_usd,license_snapshot),payments(id,provider,amount_vnd,amount_usd,currency,status,created_at)').eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: 'Không thể tải đơn hàng.' }, { status: 503 });
    const orders = (data ?? []).map((row) => ({
      id: row.id, userId: row.user_id, userEmail: user.email, userName: user.name,
      items: row.order_items.map((item: { product_id:string;quantity:number;title_snapshot:string;thumbnail_url_snapshot:string;unit_price_vnd:number|string;unit_price_usd:number|string;license_snapshot:string }) => ({ productId: item.product_id, quantity: item.quantity, title: item.title_snapshot, thumbnail: item.thumbnail_url_snapshot, priceVnd: Number(item.unit_price_vnd), priceUsd: Number(item.unit_price_usd), license: item.license_snapshot, downloadUrl: '' })),
      totalVnd: Number(row.total_vnd), totalUsd: Number(row.total_usd), currency: String(row.currency).toLowerCase() as 'vnd'|'usd',
      paymentMethod: row.payment_method, status: row.status, paymentStatus: row.payment_status,
      subtotalVnd: Number(row.subtotal_vnd), subtotalUsd: Number(row.subtotal_usd), discountVnd: Number(row.discount_vnd), discountUsd: Number(row.discount_usd), couponCode: row.coupon_code ?? undefined, createdAt: row.created_at,
      payments: toPaymentSummaries(row.payments),
    }));
    return NextResponse.json({ orders });
  }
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

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const couponCode = typeof body?.couponCode === 'string' ? body.couponCode.trim() : null;
    const { data, error } = await supabase.rpc('create_pending_order', { p_product_ids: productIds, p_coupon_code: couponCode || null });
    if (error) {
      const message = error.message.toLowerCase();
      const couponReason = message.includes('minimum')
        ? 'minimum'
        : message.includes('coupon') && error.code === '42501'
          ? 'forbidden'
          : message.includes('coupon')
            ? 'invalid'
            : undefined;
      const errorMessage = couponReason
        ? COUPON_ERROR_MESSAGE[couponReason]
        : error.code === 'P0002'
          ? 'Có sản phẩm không còn được mở bán trong giỏ hàng.'
          : error.code === '42501'
            ? 'Tài khoản không đủ điều kiện tạo đơn hàng.'
            : message.includes('invalid cart')
              ? 'Giỏ hàng không hợp lệ.'
              : 'Không thể tạo đơn hàng lúc này.';
      const status = error.code === 'P0002' ? 404 : error.code === '42501' ? 403 : 422;
      return NextResponse.json({ error: errorMessage, ...(couponReason ? { reason: couponReason } : {}) }, { status });
    }
    return NextResponse.json({ order: data, message: 'Đơn hàng đang chờ thanh toán. Chưa có cổng thanh toán được cấu hình nên quyền tải chưa được cấp.' }, { status: 201 });
  }

  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Supabase chưa được cấu hình cho môi trường production.' }, { status: 503 });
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
    paymentMethod: 'unconfigured',
    status: 'pending',
    paymentStatus: 'pending',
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

  const pendingOrder = store.createOrder(order);
  return NextResponse.json({
    order: toPublicOrder(pendingOrder),
    message: 'Đơn hàng đã được lưu ở trạng thái chờ. Website chưa xử lý thanh toán và chưa cấp quyền tải.',
  }, { status: 201 });
}
