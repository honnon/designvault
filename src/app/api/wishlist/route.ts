import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { toPublicProduct } from '@/data-access/catalog';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { listPublicProducts } from '@/data-access/catalog';
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('wishlist_items').select('product_id').eq('user_id', user.id);
    if (error) return NextResponse.json({ error: 'Could not load wishlist.' }, { status: 503 });
    const ids = new Set((data ?? []).map((item) => item.product_id));
    const products = (await listPublicProducts()).filter((product) => ids.has(product.id)).map(toPublicProduct);
    return NextResponse.json({ products });
  }
  return NextResponse.json({ products: store.getWishlist(user.id).filter((product) => product.status !== 'draft' && product.status !== 'archived').map(toPublicProduct) });
}
