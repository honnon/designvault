import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { getCatalogProduct } from '@/data-access/catalog';
export async function POST(_: Request, { params }: { params: Promise<{ productId: string }> }) { const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); const product = getCatalogProduct((await params).productId); if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 }); if (!product.isFree) return NextResponse.json({ error: 'Paid product requires purchase' }, { status: 403 }); return NextResponse.json({ entitlement: store.grantEntitlement({ userId: user.id, productId: product.id, source: 'free', status: 'active' }) }, { status: 201 }); }
