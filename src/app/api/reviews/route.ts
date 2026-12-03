import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET(request: Request) { const productId = new URL(request.url).searchParams.get('productId') ?? undefined; return NextResponse.json({ reviews: store.getReviews(productId).filter((item) => item.status === 'approved') }); }
export async function POST(request: Request) { const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }); try { return NextResponse.json({ review: store.createReview(user.id, await request.json()) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Review rejected' }, { status: 422 }); } }
