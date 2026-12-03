import { NextResponse } from 'next/server';
import { store } from '@/server/store';

export async function GET() {
  return NextResponse.json({ plans: store.getMembershipPlans().filter((plan) => plan.active) });
}
