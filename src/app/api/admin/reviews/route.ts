import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET() { const user = await currentUser(); return user?.role === 'admin' ? NextResponse.json({ reviews: store.getReviews() }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
export async function PATCH(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); const body = await request.json(); const review = store.moderateReview(String(body.id), body.status, user.id, body.moderationNote); return review ? NextResponse.json({ review }) : NextResponse.json({ error: 'Review not found' }, { status: 404 }); }
