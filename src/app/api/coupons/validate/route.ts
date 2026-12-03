import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { COUPON_ERROR_MESSAGE } from '@/constants/commerce';
import { getCatalogProduct } from '@/data-access/catalog';
import type { Product } from '@/types';

export async function POST(request: Request) {
  const user = await currentUser();
  const body = await request.json().catch(() => null);
  const productIds: string[] = Array.isArray(body?.productIds) ? body.productIds : [];
  if (!productIds.length || productIds.some((id: unknown) => typeof id !== 'string')) {
    return NextResponse.json({ error: 'Giỏ hàng không hợp lệ' }, { status: 422 });
  }
  const products: (Product | undefined)[] = productIds.map((id) => getCatalogProduct(id));
  if (products.some((product) => !product)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm trong giỏ hàng.' }, { status: 404 });
  const availableProducts = products.filter((product): product is Product => Boolean(product));
  const subtotal = availableProducts.reduce((sum, product) => sum + (product.price.rawVnd ?? 0), 0);

  const code = String(body?.code ?? '').trim();
  if (!code) {
    return NextResponse.json({ error: 'Vui lòng nhập mã giảm giá' }, { status: 422 });
  }

  const { coupon, reason } = store.inspectCoupon(code, user?.id, subtotal);
  if (!coupon || reason) {
    const errorMsg = (reason && COUPON_ERROR_MESSAGE[reason]) ?? 'Mã giảm giá không hợp lệ';
    return NextResponse.json({ error: errorMsg, reason: reason ?? 'invalid' }, { status: 422 });
  }

  const calculation = store.applyCoupon(coupon.code, subtotal, user?.id);
  return NextResponse.json({
    valid: true,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      description: coupon.description,
      minOrderValue: coupon.minOrderValue,
      maxDiscount: coupon.maxDiscount,
    },
    subtotal,
    discount: calculation.discount,
    finalTotal: Math.max(0, subtotal - calculation.discount),
  });
}
