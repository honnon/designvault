import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() { const user = await admin(); if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); return isSupabaseConfigured() ? NextResponse.json({ error: 'Admin product management is not connected to Supabase Auth yet.' }, { status: 501 }) : NextResponse.json({ products: store.getProducts() }); }
export async function POST(request: Request) { const user = await admin(); if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); if (isSupabaseConfigured()) return NextResponse.json({ error: 'Admin product management is not connected to Supabase Auth yet.' }, { status: 501 }); const product = await request.json(); if (!product?.id || !product?.title || !product?.price) return NextResponse.json({ error: 'Invalid product' }, { status: 422 }); return NextResponse.json({ product: store.createProduct({ ...product, createdAt: product.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }) }, { status: 201 }); }
export async function PATCH(request: Request) {
  const user = await admin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (isSupabaseConfigured()) return NextResponse.json({ error: 'Admin product management is not connected to Supabase Auth yet.' }, { status: 501 });
  const body = await request.json();
  if (body?.action === 'moderate') {
    const status = body?.status === 'rejected' ? 'rejected' : 'published';
    const product = store.moderateProduct(body.id, status, body.reason);
    return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  const product = store.updateProduct(body.id, body.updates);
  return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
}
export async function DELETE(request: Request) { const user = await admin(); if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); if (isSupabaseConfigured()) return NextResponse.json({ error: 'Admin product management is not connected to Supabase Auth yet.' }, { status: 501 }); const body = await request.json(); store.deleteProduct(body.id); return NextResponse.json({ ok: true }); }
