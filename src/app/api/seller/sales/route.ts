import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET() { const user = await currentUser(); return user && (user.role === 'seller' || user.role === 'admin') ? NextResponse.json({ sales: store.getSellerSales(user.id) }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
