import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';

async function admin() {
  const user = await currentUser();
  return user?.role === 'admin' ? user : undefined;
}

export async function GET() {
  const user = await admin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('seller_applications').select('*,profiles!seller_applications_user_id_fkey(name,email)').order('created_at',{ascending:false});
    if (error) return NextResponse.json({error:'Could not load seller applications.'},{status:503});
    const ids = (data ?? []).map((application) => application.id);
    const { data: details, error: detailsError } = ids.length
      ? await supabase.from('seller_application_private').select('application_id,full_name,national_id,bank_name,bank_account_number,bank_account_holder,terms_accepted_at').in('application_id', ids)
      : { data: [], error: null };
    if (detailsError) return NextResponse.json({error:'Could not load seller verification details.'},{status:503});
    const byId = new Map((details ?? []).map((detail) => [detail.application_id, detail]));
    return NextResponse.json({applications:(data??[]).map((a)=>({
      id:a.id,userId:a.user_id,userName:a.profiles?.name??'',userEmail:a.profiles?.email??'',
      portfolioUrl:a.portfolio_url,specialty:a.specialty,bio:a.bio,status:a.status,
      rejectionReason:a.rejection_reason,reviewedBy:a.reviewed_by,createdAt:a.created_at,reviewedAt:a.reviewed_at,
      fullName:byId.get(a.id)?.full_name ?? null,nationalId:byId.get(a.id)?.national_id ?? null,
      bankName:byId.get(a.id)?.bank_name ?? null,bankAccountNumber:byId.get(a.id)?.bank_account_number ?? null,
      bankAccountHolder:byId.get(a.id)?.bank_account_holder ?? null,
      termsAcceptedAt:byId.get(a.id)?.terms_accepted_at ?? null,
    })),source:'supabase'},{headers:{'Cache-Control':'private, no-store'}});
  }
  return NextResponse.json({ applications: store.getSellerApplications(), source: 'json-store' });
}

export async function PATCH(request: Request) {
  const adminUser = await admin();
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id);
  const status = body.status === 'approved' ? 'approved' : 'rejected';
  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.rpc('admin_review_seller_application',{p_application_id:id,p_status:status,p_reason:body.rejectionReason??null});
    return error?NextResponse.json({error:error.message},{status:error.code==='P0002'?404:422}):NextResponse.json({application:data});
  }
  const app = store.reviewSellerApplication(id, status, adminUser.id, body.rejectionReason);
  return app
    ? NextResponse.json({ application: app })
    : NextResponse.json({ error: 'Application not found' }, { status: 404 });
}
