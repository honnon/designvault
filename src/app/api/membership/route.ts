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
    return NextResponse.json({currentPlan:activePlan?.id??'free',membership:membership?{id:membership.id,userId:membership.user_id,planId:membership.plan_id,status:membershipStatus,startedAt:membership.started_at,expiresAt:membership.expires_at}:null,pendingRequest:pendingMembership?{id:pendingMembership.id,planId:pendingMembership.plan_id,status:'pending'}:null,membershipStatus,quota:toQuotaView(quota,effectiveLimit)});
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

  const body = await req.json().catch(() => null);
  const planId = body && typeof body === 'object' && !Array.isArray(body) && typeof body.planId === 'string' ? body.planId : '';
  if (planId !== 'pro' && planId !== 'studio') {
    return NextResponse.json({ error: 'Gói đăng ký không hợp lệ.' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data:plan,error:planError}=await supabase.from('membership_plans').select('id,price_vnd,is_active').eq('id',planId).eq('is_active',true).maybeSingle();
    if(planError)return NextResponse.json({error:'Không thể tải thông tin gói.'},{status:503});
    if(!plan||Number(plan.price_vnd)<=0)return NextResponse.json({error:'Gói đăng ký không hợp lệ.'},{status:400});
    const {data:existing,error:existingError}=await supabase.from('memberships').select('id,plan_id,status,expires_at,current_period_end').eq('user_id',user.id).in('status',['pending','active']).order('created_at',{ascending:false}).limit(10);
    if(existingError)return NextResponse.json({error:'Không thể kiểm tra yêu cầu hiện tại.'},{status:503});
    const pending=existing?.find((item)=>item.status==='pending');
    if(pending)return NextResponse.json({error:pending.plan_id===planId?'Yêu cầu nâng cấp gói này đang chờ xử lý.':'Bạn đang có yêu cầu nâng cấp khác chờ xử lý.',membership:pending},{status:409});
    const active=existing?.find((item)=>item.status==='active'&&item.plan_id===planId&&(!item.expires_at||new Date(item.expires_at)>new Date())&&(!item.current_period_end||new Date(item.current_period_end)>new Date()));
    if(active)return NextResponse.json({error:'Tài khoản đang sử dụng gói này.'},{status:409});
    const {data:membership,error:insertError}=await supabase.from('memberships').insert({user_id:user.id,plan_id:planId,status:'pending'}).select('id,plan_id,status,created_at').single();
    if(insertError?.code==='23505')return NextResponse.json({error:'Bạn đã có yêu cầu nâng cấp đang chờ xử lý.'},{status:409});
    if(insertError)return NextResponse.json({error:'Không thể lưu yêu cầu nâng cấp. Vui lòng thử lại.'},{status:503});
    return NextResponse.json({membership},{status:201});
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
