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
    return error?NextResponse.json({error:'Could not load seller applications.'},{status:503}):NextResponse.json({applications:(data??[]).map((a)=>({id:a.id,userId:a.user_id,userName:a.profiles?.name??'',userEmail:a.profiles?.email??'',portfolioUrl:a.portfolio_url,specialty:a.specialty,bio:a.bio,status:a.status,rejectionReason:a.rejection_reason,reviewedBy:a.reviewed_by,createdAt:a.created_at,reviewedAt:a.reviewed_at})),source:'supabase'});
  }
  return NextResponse.json({ applications: store.getSellerApplications(), source: 'json-store' });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';
  if (!specialty) return NextResponse.json({ error: 'Vui lòng cung cấp chuyên môn thiết kế.' }, { status: 422 });
  if (isSupabaseConfigured()) {
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('seller_applications').insert({user_id:user.id,portfolio_url:body.portfolioUrl||null,specialty,bio:body.bio||''}).select('*').single();
    if(error)return NextResponse.json({error:error.message},{status:error.code==='23505'?409:422});
    return NextResponse.json({application:data},{status:201});
  }
  try {
    const app = store.submitSellerApplication(user.id, {
      specialty,
      portfolioUrl: body.portfolioUrl,
      bio: body.bio,
    });
    return NextResponse.json({ application: app }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Error' }, { status: 400 });
  }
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
