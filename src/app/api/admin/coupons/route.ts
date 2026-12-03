import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() { return await admin() ? NextResponse.json({ coupons: store.getCoupons() }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
export async function POST(request: Request) { const user = await admin(); if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); return NextResponse.json({ coupon: store.createCoupon({ ...(await request.json()), createdBy: user.id }) }, { status: 201 }); }
export async function PATCH(request: Request) { if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); const body = await request.json(); const coupon = store.updateCoupon(String(body.id), body.updates ?? {}); return coupon ? NextResponse.json({ coupon }) : NextResponse.json({ error: 'Coupon not found' }, { status: 404 }); }
