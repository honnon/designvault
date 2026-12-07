import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { getCatalogProduct } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function POST(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const productId = (await params).productId;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('claim_free_product', { p_product_id: productId });
    if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0002' ? 404 : error.code === '42501' ? 403 : 422 });
    return NextResponse.json({ entitlement: data }, { status: 201 });
  }
  const product = getCatalogProduct(productId);
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  if (!product.isFree) return NextResponse.json({ error: 'Paid product requires purchase' }, { status: 403 });
  return NextResponse.json({ entitlement: store.grantEntitlement({ userId: user.id, productId: product.id, source: 'free', status: 'active' }) }, { status: 201 });
}
