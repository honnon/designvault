import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET() { const user = await currentUser(); return user ? NextResponse.json({ entitlements: store.getEntitlements(user.id).filter((item) => item.status === 'active'), quota: store.getQuota(user.id) }) : NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); }
