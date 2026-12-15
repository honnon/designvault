import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicUpdate } from '@/types/supabase';
async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() { if(!await admin())return NextResponse.json({error:'Forbidden'},{status:403});if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('coupons').select('*').order('created_at',{ascending:false});return error?NextResponse.json({error:'Could not load coupons.'},{status:503}):NextResponse.json({coupons:data??[],source:'supabase'});}return NextResponse.json({ coupons: store.getCoupons(), source: 'json-store' }); }
export async function POST(request: Request) {
  const user=await admin();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();
  if(isSupabaseConfigured()){
    const row={code:String(body.code??'').trim().toUpperCase(),discount_type:body.type,percent_value:body.type==='percent'?Number(body.value):null,fixed_value_vnd:body.type==='fixed'?Number(body.value):null,fixed_value_usd:null,description:body.description??null,min_order_value_vnd:body.minOrderValue??null,max_discount_vnd:body.maxDiscount??null,usage_limit:body.usageLimit??null,is_active:body.active??true,expires_at:body.expiresAt??null,created_by:user.id};
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('coupons').insert(row).select('*').single();return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({coupon:data},{status:201});
  }
  return NextResponse.json({ coupon: store.createCoupon({ ...body, createdBy: user.id }) }, { status: 201 });
}
export async function PATCH(request: Request) {
  if(!await admin())return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();
  if(isSupabaseConfigured()){
    const u=body.updates??{};const updates:PublicUpdate<'coupons'>={};if(u.active!==undefined)updates.is_active=u.active;if(u.description!==undefined)updates.description=u.description;if(u.usageLimit!==undefined)updates.usage_limit=u.usageLimit;if(u.expiresAt!==undefined)updates.expires_at=u.expiresAt;if(u.value!==undefined){updates.percent_value=u.type==='percent'?u.value:null;updates.fixed_value_vnd=u.type==='fixed'?u.value:null;}
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('coupons').update(updates).eq('id',String(body.id)).select('*').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({coupon:data}):NextResponse.json({error:'Coupon not found'},{status:404});
  }
  const coupon=store.updateCoupon(String(body.id),body.updates??{});return coupon?NextResponse.json({coupon}):NextResponse.json({error:'Coupon not found'},{status:404});
}
