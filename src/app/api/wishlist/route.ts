import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { toPublicProduct } from '@/data-access/catalog';
import { store } from '@/server/store';
export async function GET() { const user = await currentUser(); return user ? NextResponse.json({ products: store.getWishlist(user.id).filter((product) => product.status !== 'draft' && product.status !== 'archived').map(toPublicProduct) }) : NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); }
