import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { COUPON_ERROR_MESSAGE } from '@/constants/commerce';
import { getCatalogProduct } from '@/data-access/catalog';
import type { Product } from '@/types';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { listPublicProducts } from '@/data-access/catalog';

type CouponValidationResult = {
  coupon?: {
    id?: string;
    code?: string;
    discount_type?: string;
    percent_value?: number | string | null;
    fixed_value_vnd?: number | string | null;
    description?: string | null;
    min_order_value_vnd?: number | string | null;
    max_discount_vnd?: number | string | null;
  };
  subtotal_vnd?: number | string;
  discount_vnd?: number | string;
  final_total_vnd?: number | string;
};

export async function POST(request: Request) {
  const user = await currentUser();
  const body = await request.json().catch(() => null);
  const productIds: string[] = Array.isArray(body?.productIds) ? body.productIds : [];
  if (!productIds.length || productIds.some((id: unknown) => typeof id !== 'string')) {
    return NextResponse.json({ error: 'Giỏ hàng không hợp lệ' }, { status: 422 });
  }
  const code = String(body?.code ?? '').trim();
  if (!code) return NextResponse.json({ error: 'Vui lòng nhập mã giảm giá' }, { status: 422 });
  if (isSupabaseConfigured()) {
    if (!user) return NextResponse.json({error:'Đăng nhập để áp dụng mã giảm giá.'},{status:401});
    const catalog=await listPublicProducts();
    const selected=productIds.map((id)=>catalog.find((product)=>product.id===id));
    if(selected.some((product)=>!product))return NextResponse.json({error:'Không tìm thấy sản phẩm trong giỏ hàng.'},{status:404});
    const subtotalVnd=selected.reduce((sum,product)=>sum+(product?.price.rawVnd??0),0);
    const subtotalUsd=selected.reduce((sum,product)=>sum+(product?.price.rawUsd??0),0);
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.rpc('validate_coupon',{p_code:code,p_subtotal_vnd:subtotalVnd,p_subtotal_usd:subtotalUsd});
    if(error){
      const reason = error.code === '42501'
        ? 'forbidden'
        : error.code === '22023' && error.message.toLowerCase().includes('minimum')
          ? 'minimum'
          : 'invalid';
      return NextResponse.json({error:COUPON_ERROR_MESSAGE[reason],reason},{status:422});
    }
    const result=data as unknown as CouponValidationResult|null;
    if(!result?.coupon||result.subtotal_vnd===undefined||result.discount_vnd===undefined||result.final_total_vnd===undefined)return NextResponse.json({error:'Không nhận được kết quả kiểm tra mã giảm giá.'},{status:503});
    return NextResponse.json({valid:true,coupon:{id:result.coupon.id,code:result.coupon.code,type:result.coupon.discount_type,value:result.coupon.percent_value??result.coupon.fixed_value_vnd,description:result.coupon.description,minOrderValue:result.coupon.min_order_value_vnd,maxDiscount:result.coupon.max_discount_vnd},subtotal:Number(result.subtotal_vnd),discount:Number(result.discount_vnd),finalTotal:Number(result.final_total_vnd)});
  }
  const products: (Product | undefined)[] = productIds.map((id) => getCatalogProduct(id));
  if (products.some((product) => !product)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm trong giỏ hàng.' }, { status: 404 });
  const availableProducts = products.filter((product): product is Product => Boolean(product));
  const subtotal = availableProducts.reduce((sum, product) => sum + (product.price.rawVnd ?? 0), 0);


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
