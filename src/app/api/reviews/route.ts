import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function GET(request: Request) {
  const productId = new URL(request.url).searchParams.get('productId') ?? undefined;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from('reviews').select('id,product_id,user_id,user_name_snapshot,user_avatar_snapshot,rating,comment,status,created_at,updated_at').eq('status', 'approved').order('created_at', { ascending: false });
    if (productId) query = query.eq('product_id', productId);
    const { data, error } = await query;
    return error ? NextResponse.json({ error: 'Could not load reviews.' }, { status: 503 }) : NextResponse.json({ reviews: (data ?? []).map((r) => ({ id:r.id,productId:r.product_id,userId:r.user_id,userName:r.user_name_snapshot,userAvatar:r.user_avatar_snapshot,rating:r.rating,comment:r.comment,status:r.status,createdAt:r.created_at,updatedAt:r.updated_at })) });
  }
  return NextResponse.json({ reviews: store.getReviews(productId).filter((item) => item.status === 'approved') });
}
export async function POST(request: Request) {
  const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('reviews').insert({ user_id:user.id,product_id:body?.productId,user_name_snapshot:user.name,user_avatar_snapshot:user.avatar??null,rating:body?.rating,comment:body?.comment,status:'pending' }).select('id,product_id,user_id,user_name_snapshot,user_avatar_snapshot,rating,comment,status,created_at,updated_at').single();
    if (error) return NextResponse.json({ error: error.message }, { status: error.code === '42501' ? 403 : 422 });
    return NextResponse.json({ review:data }, { status:201 });
  }
  try { return NextResponse.json({ review: store.createReview(user.id, body) }, { status: 201 }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Review rejected' }, { status: 422 }); }
}
