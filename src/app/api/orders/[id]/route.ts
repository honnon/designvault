import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { toPublicOrder } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { toPaymentSummaries } from '@/server/payment-summary';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user=await currentUser();if(!user)return NextResponse.json({error:'Unauthenticated'},{status:401});const id=(await params).id;
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('orders').select('*,order_items(id,product_id,quantity,title_snapshot,thumbnail_url_snapshot,unit_price_vnd,unit_price_usd,license_snapshot),payments(id,provider,amount_vnd,amount_usd,currency,status,created_at)').eq('user_id',user.id).eq('id',id).maybeSingle();
    if(error)return NextResponse.json({error:'Could not load order.'},{status:503});if(!data)return NextResponse.json({error:'Order not found'},{status:404});
    return NextResponse.json({order:{id:data.id,userId:data.user_id,userEmail:user.email,userName:user.name,items:(data.order_items??[]).map((i:{product_id:string;quantity:number;title_snapshot:string;thumbnail_url_snapshot:string;unit_price_vnd:number|string;unit_price_usd:number|string;license_snapshot:string})=>({productId:i.product_id,quantity:i.quantity,title:i.title_snapshot,thumbnail:i.thumbnail_url_snapshot,priceVnd:Number(i.unit_price_vnd),priceUsd:Number(i.unit_price_usd),license:i.license_snapshot,downloadUrl:''})),totalVnd:Number(data.total_vnd),totalUsd:Number(data.total_usd),currency:String(data.currency).toLowerCase(),paymentMethod:data.payment_method,status:data.status,paymentStatus:data.payment_status,subtotalVnd:Number(data.subtotal_vnd),subtotalUsd:Number(data.subtotal_usd),discountVnd:Number(data.discount_vnd),discountUsd:Number(data.discount_usd),couponCode:data.coupon_code,createdAt:data.created_at,payments:toPaymentSummaries(data.payments)}});
  }
  const order=store.getOrder(user.id,id);return order?NextResponse.json({order:toPublicOrder(order)}):NextResponse.json({error:'Order not found'},{status:404});
}
export async function DELETE(_: Request,{params}:{params:Promise<{id:string}>}){
  const user=await currentUser();if(!user)return NextResponse.json({error:'Unauthenticated'},{status:401});const id=(await params).id;
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.rpc('cancel_pending_order',{p_order_id:id});
    if(error)return NextResponse.json({error:error.code==='P0002'?'Không tìm thấy đơn đang chờ thanh toán để hủy.':error.message},{status:error.code==='P0002'?404:error.code==='42501'?403:422});
    return NextResponse.json({order:data});
  }
  const order=store.cancelPendingOrder(user.id,id);return order?NextResponse.json({order:toPublicOrder(order)}):NextResponse.json({error:'Không tìm thấy đơn đang chờ thanh toán để hủy.'},{status:404});
}
