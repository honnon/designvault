import { NextResponse } from 'next/server';
import { store } from '@/server/store';
import { currentUser } from '@/server/auth';

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const membership = user ? store.getMembership(user.id) : undefined;
  const expired = Boolean(membership?.expiresAt && new Date(membership.expiresAt) <= new Date());
  return NextResponse.json({
    currentPlan: store.getUserMembershipPlan(user.id),
    membership: membership ?? null,
    membershipStatus: !membership ? 'free' : expired ? 'expired' : membership.status,
    quota: store.getQuota(user.id),
  });
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const planId = typeof body.planId === 'string' ? body.planId : 'free';

  const plan = store.getMembershipPlan(planId);
  if (!plan) {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
  }

  return NextResponse.json({
    error: plan.priceVnd > 0 || plan.priceUsd > 0
      ? 'Thanh toán và kích hoạt gói thành viên chưa được triển khai.'
      : 'Không cần kích hoạt thêm gói miễn phí cho tài khoản này.',
    reason: 'membership_payment_unavailable',
  }, { status: 501 });
}
