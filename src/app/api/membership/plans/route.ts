import { NextResponse } from 'next/server';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';

export async function GET() {
  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('membership_plans').select('id,name,price_vnd,price_usd,download_limit,billing_interval,description,is_active,created_at,updated_at').eq('is_active',true).order('price_vnd');
    if(error)return NextResponse.json({error:'Could not load plans.'},{status:503});
    return NextResponse.json({plans:(data??[]).map((p)=>({id:p.id,name:p.name,priceVnd:Number(p.price_vnd),priceUsd:Number(p.price_usd),billingInterval:p.billing_interval,downloadLimit:p.download_limit,description:p.description,active:p.is_active,createdAt:p.created_at,updatedAt:p.updated_at}))});
  }
  return NextResponse.json({ plans: store.getMembershipPlans().filter((plan) => plan.active).map((plan) => ({ ...plan, billingInterval: plan.billingInterval ?? 'month' })) });
}
