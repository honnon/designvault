import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { toPublicOrder } from '@/data-access/catalog';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) { const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); const order = store.getOrder(user.id, (await params).id); return order ? NextResponse.json({ order: toPublicOrder(order) }) : NextResponse.json({ error: 'Order not found' }, { status: 404 }); }
