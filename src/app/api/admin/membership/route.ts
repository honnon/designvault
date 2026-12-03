import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET() { const user = await currentUser(); return user?.role === 'admin' ? NextResponse.json({ plans: store.getMembershipPlans() }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
export async function PATCH(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); return NextResponse.json({ plan: store.createMembershipPlan(await request.json()) }); }
