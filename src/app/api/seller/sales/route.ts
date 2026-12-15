import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function GET() {
  const user=await currentUser();if(!user||!['seller','admin'].includes(user.role))return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('order_items').select('id,order_id,product_id,seller_id,quantity,title_snapshot,unit_price_vnd,unit_price_usd,created_at,orders!inner(id,status,payment_status,currency,created_at)').eq('seller_id',user.id).order('created_at',{ascending:false}).limit(300);
    return error?NextResponse.json({error:'Không thể tải đơn bán.'},{status:503}):NextResponse.json({sales:(data??[]).map((i)=>{const order=Array.isArray(i.orders)?i.orders[0]:i.orders;return{id:i.id,orderId:i.order_id,productId:i.product_id,title:i.title_snapshot,quantity:i.quantity,amountVnd:Number(i.unit_price_vnd)*i.quantity,amountUsd:Number(i.unit_price_usd)*i.quantity,currency:order?.currency??'VND',status:order?.status??'unknown',paymentStatus:order?.payment_status??'unknown',createdAt:order?.created_at??i.created_at};})},{headers:{'Cache-Control':'private, no-store'}});
  }
  return NextResponse.json({ sales: store.getSellerSales(user.id) });
}
