import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function GET() {
  const user=await currentUser();if(!user||!['seller','admin'].includes(user.role))return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('order_items').select('id,order_id,product_id,seller_id,quantity,title_snapshot,unit_price_vnd,unit_price_usd,orders!inner(id,status,payment_status,created_at,user_id)').eq('seller_id',user.id).eq('orders.status','completed').eq('orders.payment_status','paid').order('created_at',{ascending:false});
    return error?NextResponse.json({error:'Could not load seller sales.'},{status:503}):NextResponse.json({sales:(data??[]).map((i)=>{const order=Array.isArray(i.orders)?i.orders[0]:i.orders;return{id:i.id,orderId:i.order_id,productId:i.product_id,title:i.title_snapshot,quantity:i.quantity,amountVnd:Number(i.unit_price_vnd)*i.quantity,amountUsd:Number(i.unit_price_usd)*i.quantity,status:order?.status,paymentStatus:order?.payment_status,createdAt:order?.created_at};})});
  }
  return NextResponse.json({ sales: store.getSellerSales(user.id) });
}
