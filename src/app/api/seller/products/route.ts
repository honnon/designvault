import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
async function seller() { const user = await currentUser(); return user && (user.role === 'seller' || user.role === 'admin') ? user : undefined; }
export async function GET() { const user = await seller(); return user ? NextResponse.json({ products: store.getSellerProducts(user.id) }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
export async function POST(request: Request) { const user = await seller(); if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); try { return NextResponse.json({ product: store.createSellerProduct(user.id, await request.json()) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid product' }, { status: 422 }); } }
