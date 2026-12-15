import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicRow } from '@/types/supabase';

async function admin() {
  const user = await currentUser();
  return user?.role === 'admin' ? user : undefined;
}
type SupabaseReport = PublicRow<'violation_reports'>;
function mapReport(r:SupabaseReport){return{id:r.id,reporterUserId:r.reporter_user_id,reporterEmail:r.reporter_email,targetType:r.target_type as 'product'|'review'|'user',targetId:r.target_id,targetTitle:r.target_title,reason:r.reason,details:r.details,status:r.status as 'pending'|'resolved'|'dismissed',resolvedBy:r.resolved_by,resolutionNote:r.resolution_note,createdAt:r.created_at,resolvedAt:r.resolved_at};}

export async function GET() {
  const user = await admin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('violation_reports').select('*').order('created_at',{ascending:false});return error?NextResponse.json({error:'Could not load reports.'},{status:503}):NextResponse.json({reports:(data??[]).map(mapReport),source:'supabase'});}
  return NextResponse.json({ reports: store.getViolationReports(), source: 'json-store' });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (!body.targetId || !body.targetType || !body.reason) {
    return NextResponse.json({ error: 'Thông tin báo cáo vi phạm không hợp lệ.' }, { status: 422 });
  }
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('violation_reports').insert({reporter_user_id:user.id,reporter_email:user.email,target_type:body.targetType,target_id:String(body.targetId),target_title:body.targetTitle??null,reason:String(body.reason),details:body.details??null,status:'pending'}).select('*').single();
    return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({report:mapReport(data)},{status:201});
  }
  const report = store.createViolationReport(user.id, user.email, {
    targetType: body.targetType,
    targetId: body.targetId,
    targetTitle: body.targetTitle,
    reason: body.reason,
    details: body.details,
  });
  return NextResponse.json({ report }, { status: 201 });
}

export async function PATCH(request: Request) {
  const adminUser = await admin();
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id);
  const status = body.status === 'dismissed' ? 'dismissed' : 'resolved';
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();
    const {data,error}=await supabase.from('violation_reports').update({status,resolved_by:adminUser.id,resolution_note:body.resolutionNote??null,resolved_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',id).select('*').maybeSingle();
    return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({report:mapReport(data)}):NextResponse.json({error:'Report not found'},{status:404});
  }
  const report = store.resolveViolationReport(id, status, adminUser.id, body.resolutionNote);
  return report
    ? NextResponse.json({ report })
    : NextResponse.json({ error: 'Report not found' }, { status: 404 });
}
