import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { store } from '@/server/store';
import type { PublicUpdate } from '@/types/supabase';

export async function GET() {
  const user=await currentUser();
  return user?NextResponse.json({profile:user}):NextResponse.json({error:'Unauthenticated'},{status:401});
}

export async function PATCH(request: Request) {
  const user=await currentUser();if(!user)return NextResponse.json({error:'Unauthenticated'},{status:401});
  const body=await request.json().catch(()=>null);
  if(isSupabaseConfigured()){
    const updates:PublicUpdate<'profiles'>={};
    if(typeof body?.name==='string'){const name=body.name.trim();if(!name||name.length>100)return NextResponse.json({error:'Tên hiển thị không hợp lệ.'},{status:422});updates.name=name;}
    if(body?.avatarUrl===null||typeof body?.avatarUrl==='string'){
      const avatar=body.avatarUrl?.trim()||'';
      if(avatar){try{const parsed=new URL(avatar,request.url);if(!['http:','https:'].includes(parsed.protocol))return NextResponse.json({error:'Đường dẫn ảnh đại diện không hợp lệ.'},{status:422});}catch{return NextResponse.json({error:'Đường dẫn ảnh đại diện không hợp lệ.'},{status:422});}}
      updates.avatar_url=avatar||null;
    }
    if(!Object.keys(updates).length)return NextResponse.json({error:'Không có thay đổi hợp lệ.'},{status:422});
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('profiles').update(updates).eq('id',user.id).select('id,email,name,role,avatar_url,is_locked,created_at').single();
    return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({profile:{...user,name:data.name,avatar:data.avatar_url??undefined}});
  }
  const name=typeof body?.name==='string'?body.name.trim():undefined;
  if(name!==undefined&&(!name||name.length>100))return NextResponse.json({error:'Tên hiển thị không hợp lệ.'},{status:422});
  const avatar=typeof body?.avatarUrl==='string'?body.avatarUrl.trim():undefined;
  if(avatar){try{const parsed=new URL(avatar,request.url);if(!['http:','https:'].includes(parsed.protocol))return NextResponse.json({error:'Đường dẫn ảnh đại diện không hợp lệ.'},{status:422});}catch{return NextResponse.json({error:'Đường dẫn ảnh đại diện không hợp lệ.'},{status:422});}}
  const updated=store.updateUserProfile(user.id,{...(name!==undefined?{name}:{}),...(avatar!==undefined?{avatar}:{})});
  return updated?NextResponse.json({profile:updated}):NextResponse.json({error:'Profile not found'},{status:404});
}
