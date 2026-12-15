import { NextResponse } from 'next/server';
import { store } from '@/server/store';
import { currentUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { firstRelated, toQuotaView } from '@/server/quota';

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const [{data:memberships,error:membershipError},{data:quota,error:quotaError},{data:freePlan,error:freePlanError}] = await Promise.all([
      supabase.from('memberships').select('*,membership_plans(id,name,price_vnd,price_usd,download_limit)').eq('user_id',user.id).in('status',['active','pending','expired']).order('started_at',{ascending:false}).limit(10),
      supabase.from('download_quotas').select('download_limit,downloads_used,period_start,period_end').eq('user_id',user.id).maybeSingle(),
      supabase.from('membership_plans').select('download_limit').eq('id','free').maybeSingle(),
    ]);
    if(membershipError||quotaError||freePlanError)return NextResponse.json({error:'Could not load membership status.'},{status:503});
    const activeMembership=memberships?.find((item)=>item.status==='active'&&(!item.expires_at||new Date(item.expires_at)>new Date())&&(!item.current_period_end||new Date(item.current_period_end)>new Date()));
    const pendingMembership=memberships?.find((item)=>item.status==='pending');
    const expiredMembership=memberships?.find((item)=>item.status==='expired'||(item.status==='active'&&((item.expires_at&&new Date(item.expires_at)<=new Date())||(item.current_period_end&&new Date(item.current_period_end)<=new Date()))));
    const membership=activeMembership??pendingMembership??expiredMembership;
    const membershipStatus=activeMembership?'active':pendingMembership?'pending':expiredMembership?'expired':'free';
    const activePlan=firstRelated(activeMembership?.membership_plans);
    const effectiveLimit=activePlan?.download_limit??freePlan?.download_limit??quota?.download_limit??10;
    return NextResponse.json({currentPlan:activePlan?.id??'free',membership:membership?{id:membership.id,userId:membership.user_id,planId:membership.plan_id,status:membershipStatus,startedAt:membership.started_at,expiresAt:membership.expires_at}:null,membershipStatus,quota:toQuotaView(quota,effectiveLimit)});
  }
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

  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data:plan}=await supabase.from('membership_plans').select('id,price_vnd,price_usd').eq('id',planId).eq('is_active',true).maybeSingle();
    if(!plan)return NextResponse.json({error:'Invalid plan'},{status:400});
    return NextResponse.json({error:Number(plan.price_vnd)>0||Number(plan.price_usd)>0?'Thanh toán gói thành viên chưa được cấu hình. Gói chưa được kích hoạt.':'Gói miễn phí đã được cấp mặc định cho tài khoản.',reason:'membership_payment_unavailable'},{status:501});
  }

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
