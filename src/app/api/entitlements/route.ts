import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { firstRelated, toQuotaView } from '@/server/quota';
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [{ data: entitlements, error }, { data: quota, error: quotaError }, { data: activeMemberships, error: membershipError }, { data: freePlan, error: freePlanError }, { data: downloads, error: downloadsError }] = await Promise.all([
      supabase.from('entitlements').select('id,user_id,product_id,order_id,source,source_id,status,granted_at').eq('user_id', user.id).eq('status', 'active'),
      supabase.from('download_quotas').select('download_limit,downloads_used,period_start,period_end').eq('user_id', user.id).maybeSingle(),
      supabase.from('memberships').select('expires_at,current_period_end,membership_plans(download_limit)').eq('user_id',user.id).eq('status','active').order('started_at',{ascending:false}).limit(10),
      supabase.from('membership_plans').select('download_limit').eq('id','free').maybeSingle(),
      supabase.from('downloads').select('id,product_id,downloaded_at').eq('user_id', user.id).order('downloaded_at', { ascending: false }).limit(50),
    ]);
    if (error||quotaError||membershipError||freePlanError||downloadsError) return NextResponse.json({ error: 'Không tải được quyền sở hữu và quota.' }, { status: 503 });
    const now=new Date();
    const membership=activeMemberships?.find((item)=>(!item.expires_at||new Date(item.expires_at)>now)&&(!item.current_period_end||new Date(item.current_period_end)>now));
    const membershipPlan=firstRelated(membership?.membership_plans);
    const downloadLimit=membershipPlan?.download_limit??freePlan?.download_limit??quota?.download_limit??10;
    return NextResponse.json({
      entitlements:(entitlements??[]).map((item)=>({id:item.id,userId:item.user_id,productId:item.product_id,orderId:item.order_id,source:item.source,sourceId:item.source_id,status:item.status,grantedAt:item.granted_at})),
      quota:toQuotaView(quota,downloadLimit),
      downloadHistory:(downloads??[]).map((item)=>({id:item.id,productId:item.product_id,downloadedAt:item.downloaded_at})),
    });
  }
  return NextResponse.json({ entitlements: store.getEntitlements(user.id).filter((item) => item.status === 'active'), quota: store.getQuota(user.id), downloadHistory: store.getDownloadHistory(user.id) });
}
