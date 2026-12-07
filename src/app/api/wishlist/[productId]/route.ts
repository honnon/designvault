import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { getCatalogProduct, toPublicProduct } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function POST(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const productId = (await params).productId;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {data:product}=await supabase.from('products').select('id').eq('id',productId).eq('status','published').maybeSingle();
    if(!product)return NextResponse.json({error:'Product not found'},{status:404});
    const { error } = await supabase.from('wishlist_items').upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
    if (error) return NextResponse.json({ error: 'Product could not be added to wishlist.' }, { status: 422 });
    return NextResponse.json({ ok: true });
  }
  const product = getCatalogProduct(productId);
  if (!product || !store.addWishlist(user.id, product.id)) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  return NextResponse.json({ products: store.getWishlist(user.id).filter((item) => item.status !== 'draft' && item.status !== 'archived').map(toPublicProduct) });
}
export async function DELETE(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const productId = (await params).productId;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('wishlist_items').delete().eq('user_id', user.id).eq('product_id', productId);
    return error ? NextResponse.json({ error: 'Could not update wishlist.' }, { status: 422 }) : NextResponse.json({ ok: true });
  }
  store.removeWishlist(user.id, productId); return NextResponse.json({ ok: true });
}
