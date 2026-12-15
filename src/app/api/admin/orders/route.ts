import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { toPublicOrder } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { toPaymentSummaries } from '@/server/payment-summary';
export async function GET() {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('orders').select('*,profiles(email,name),order_items(id,product_id,seller_id,quantity,title_snapshot,thumbnail_url_snapshot,unit_price_vnd,unit_price_usd,license_snapshot),payments(id,provider,amount_vnd,amount_usd,currency,status,created_at)').order('created_at',{ascending:false});
    return error?NextResponse.json({error:'Could not load orders.'},{status:503}):NextResponse.json({orders:(data??[]).map((o)=>({
      id:o.id,userId:o.user_id,userEmail:o.profiles?.email??'',userName:o.profiles?.name??'',
      items:(o.order_items??[]).map((i)=>({productId:i.product_id,sellerId:i.seller_id??undefined,quantity:i.quantity,title:i.title_snapshot,thumbnail:i.thumbnail_url_snapshot,priceVnd:Number(i.unit_price_vnd),priceUsd:Number(i.unit_price_usd),license:i.license_snapshot,downloadUrl:''})),
      totalVnd:Number(o.total_vnd),totalUsd:Number(o.total_usd),currency:String(o.currency).toLowerCase(),paymentMethod:o.payment_method,status:o.status,paymentStatus:o.payment_status,
      subtotalVnd:Number(o.subtotal_vnd),subtotalUsd:Number(o.subtotal_usd),discountVnd:Number(o.discount_vnd),discountUsd:Number(o.discount_usd),couponCode:o.coupon_code,createdAt:o.created_at,
      payments:toPaymentSummaries(o.payments),
    })),source:'supabase'});
  }
  return NextResponse.json({ orders: store.getAllOrders().map(toPublicOrder), source: 'json-store' });
}
