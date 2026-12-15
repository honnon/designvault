import { NextResponse } from 'next/server';
import { UI_STRINGS } from '@/constants/ui-strings';
import { getSupabaseConfig } from '@/server/supabase-rest';
import { listPublicArticles } from '@/data-access/catalog';
import { currentUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicUpdate } from '@/types/supabase';

export async function GET() {
  try {
    const user = await currentUser();
    if (user?.role === 'admin' && isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.from('articles').select('*').order('created_at', { ascending: false });
      if (error) return NextResponse.json({ error: 'Content service is temporarily unavailable.' }, { status: 503 });
      return NextResponse.json({ articles: data ?? [], source: 'supabase' });
    }
    return NextResponse.json({ articles: await listPublicArticles(), source: getSupabaseConfig() ? 'supabase' : 'static-seed' });
  } catch {
    return NextResponse.json({ error: 'Content service is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});if(!isSupabaseConfigured())return NextResponse.json({error:`${UI_STRINGS.notImplemented} — cần bật Supabase để lưu bài viết.`},{status:501});
  const body=await request.json().catch(()=>null);const title=typeof body?.title==='string'?body.title.trim():'';if(!title)return NextResponse.json({error:'Article title is required.'},{status:422});
  const slug=String(body.slug??title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));const supabase=await createSupabaseServerClient();
  const {data,error}=await supabase.from('articles').insert({slug,title,category:body.category??'Editorial',read_time:body.readTime??'',image_url:body.image??'',excerpt:body.excerpt??'',content:body.content??'',author_user_id:user.id,author_name_snapshot:user.name,author_avatar_snapshot:user.avatar??null,published_at:body.publishedAt??new Date().toISOString(),status:body.status==='published'?'published':'draft'}).select('*').single();
  return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({article:data},{status:201});
}
export async function PATCH(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});if(!isSupabaseConfigured())return NextResponse.json({error:'Supabase is not configured.'},{status:501});const body=await request.json();const u=body.updates??{};const row:PublicUpdate<'articles'>={updated_at:new Date().toISOString()};for(const [key,column] of [['title','title'],['category','category'],['readTime','read_time'],['image','image_url'],['excerpt','excerpt'],['content','content'],['status','status']] as const)if(u[key]!==undefined)row[column]=u[key];if(u.slug!==undefined)row.slug=u.slug;const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('articles').update(row).eq('id',String(body.id)).select('*').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({article:data}):NextResponse.json({error:'Article not found'},{status:404});
}
export async function DELETE(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});if(!isSupabaseConfigured())return NextResponse.json({error:'Supabase is not configured.'},{status:501});const body=await request.json();const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('articles').update({status:'archived',updated_at:new Date().toISOString()}).eq('id',String(body.id)).select('id').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({archived:true}):NextResponse.json({error:'Article not found'},{status:404});
}
