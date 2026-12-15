import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { firstRelated } from '@/server/quota';

async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() {
  if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('profiles').select('id,email,name,role,avatar_url,is_locked,lock_reason,locked_at,created_at,download_quotas(download_limit,downloads_used)').order('created_at',{ascending:false});
    return error ? NextResponse.json({ error:'Could not load profiles.' },{status:503}) : NextResponse.json({ users:(data??[]).map((p)=>{const quota=firstRelated(p.download_quotas);return{id:p.id,email:p.email,name:p.name,role:p.role,avatar:p.avatar_url,isLocked:p.is_locked,lockReason:p.lock_reason,lockedAt:p.locked_at,createdAt:p.created_at,downloadQuota:quota?.download_limit??10,downloadsUsed:quota?.downloads_used??0};}),source:'supabase' });
  }
  return NextResponse.json({ users: store.getUsers(), source: 'json-store' });
}
export async function PATCH(request: Request) {
  const actor = await admin(); if (!actor) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json();
  const userId = String(body?.userId);
  if (isSupabaseConfigured()) {
    if (actor.id === userId && body?.action === 'lock') return NextResponse.json({ error:'You cannot lock your own administrator account.' },{status:422});
    const supabase = await createSupabaseServerClient();
    let error;
    if (body?.action === 'lock' || body?.action === 'unlock') {
      const { error: rpcError } = await supabase.rpc('admin_set_profile_lock',{p_user_id:userId,p_is_locked:body.action==='lock',p_lock_reason:body.action==='lock'?(body.reason||'Vi phạm điều khoản dịch vụ'):null}); error=rpcError;
    } else {
      const role = body?.role === 'user' || body?.role === 'visitor' ? 'member' : body?.role;
      if (!['member','seller','admin'].includes(role)) return NextResponse.json({error:'Invalid role'},{status:422});
      if (actor.id === userId && role !== 'admin') return NextResponse.json({error:'Cannot remove your own administrator role.'},{status:422});
      const result = await supabase.rpc('admin_set_profile_role',{p_user_id:userId,p_role:role}); error=result.error;
    }
    if (error) return NextResponse.json({error:error.message},{status:error.code==='P0002'?404:422});
    const { data } = await supabase.from('profiles').select('id,email,name,role,is_locked,lock_reason,locked_at,created_at').eq('id',userId).maybeSingle();
    return data ? NextResponse.json({user:data}) : NextResponse.json({error:'Profile not found'},{status:404});
  }

  if (body?.action === 'lock') {
    const reason = typeof body?.reason === 'string' && body.reason.trim() ? body.reason.trim() : 'Vi phạm điều khoản dịch vụ';
    const user = store.lockUser(userId, reason);
    return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (body?.action === 'unlock') {
    const user = store.unlockUser(userId);
    return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const allowed = ['visitor', 'member', 'seller', 'user', 'admin'] as const;
  if (!allowed.includes(body?.role)) return NextResponse.json({ error: 'Invalid role' }, { status: 422 });
  const user = store.updateUserRole(userId, body.role);
  return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
}
