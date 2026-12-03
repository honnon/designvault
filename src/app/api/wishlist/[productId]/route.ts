import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { getCatalogProduct, toPublicProduct } from '@/data-access/catalog';
export async function POST(_: Request, { params }: { params: Promise<{ productId: string }> }) { const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); const product = getCatalogProduct((await params).productId); if (!product || !store.addWishlist(user.id, product.id)) return NextResponse.json({ error: 'Product not found' }, { status: 404 }); return NextResponse.json({ products: store.getWishlist(user.id).filter((item) => item.status !== 'draft' && item.status !== 'archived').map(toPublicProduct) }); }
export async function DELETE(_: Request, { params }: { params: Promise<{ productId: string }> }) { const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); store.removeWishlist(user.id, (await params).productId); return NextResponse.json({ ok: true }); }
