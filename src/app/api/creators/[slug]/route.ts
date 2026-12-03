import { NextResponse } from 'next/server';
import { store } from '@/server/store';
import { toPublicProduct } from '@/data-access/catalog';
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) { const slug = (await params).slug; const creator = store.getCreatorProfile(slug); if (!creator) return NextResponse.json({ error: 'Creator not found' }, { status: 404 }); const products = store.getCreatorProducts(slug).filter((item) => item.status !== 'draft' && item.status !== 'archived').map(toPublicProduct); return NextResponse.json({ creator, products }); }
