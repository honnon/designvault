import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { toPublicOrder } from '@/data-access/catalog';
export async function GET() { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); return NextResponse.json({ orders: store.getAllOrders().map(toPublicOrder) }); }
