import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function GET() {
  const user = await currentUser(); if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('reviews').select('*').order('created_at',{ascending:false});return error?NextResponse.json({error:'Could not load reviews.'},{status:503}):NextResponse.json({reviews:data??[],source:'supabase'});}
  return NextResponse.json({ reviews: store.getReviews(), source: 'json-store' });
}
export async function PATCH(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();
  if(isSupabaseConfigured()){const status=['approved','rejected'].includes(body.status)?body.status:'pending';const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('reviews').update({status,moderated_by:user.id,moderation_note:body.moderationNote??null,updated_at:new Date().toISOString()}).eq('id',String(body.id)).select('*').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({review:data}):NextResponse.json({error:'Review not found'},{status:404});}
  const review=store.moderateReview(String(body.id),body.status,user.id,body.moderationNote);return review?NextResponse.json({review}):NextResponse.json({error:'Review not found'},{status:404});
}
