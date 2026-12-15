import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { listPublicCategories } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicUpdate } from '@/types/supabase';
export async function GET() {
  try { return NextResponse.json({ categories: await listPublicCategories() }); }
  catch (error) {
    console.error('[api/categories] Catalog request failed.', error);
    return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 });
  }
}
export async function POST(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();
  if(isSupabaseConfigured()){
    const name=String(body.name??'').trim();if(!name)return NextResponse.json({error:'Category name is required.'},{status:422});const slug=name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('categories').insert({name,slug,description:body.description??'',color:body.color??null,is_active:body.isActive??true,sort_order:body.sortOrder??0}).select('*').single();return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({category:{id:data.id,name:data.name,slug:data.slug,description:data.description,color:data.color,isActive:data.is_active,sortOrder:data.sort_order,createdAt:data.created_at,updatedAt:data.updated_at}},{status:201});
  }
  try { return NextResponse.json({ category: store.createCategory(body) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid category' }, { status: 422 }); }
}
export async function PATCH(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();
  if(isSupabaseConfigured()){
    const u=body.updates??{};const row:PublicUpdate<'categories'>={updated_at:new Date().toISOString()};if(u.name!==undefined){row.name=u.name;row.slug=String(u.name).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}if(u.description!==undefined)row.description=u.description;if(u.color!==undefined)row.color=u.color;if(u.sortOrder!==undefined)row.sort_order=u.sortOrder;if(u.isActive!==undefined)row.is_active=u.isActive;if(u.thumbnail!==undefined)row.thumbnail_url=u.thumbnail;const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('categories').update(row).eq('id',String(body.id)).select('*').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({category:{id:data.id,name:data.name,slug:data.slug,description:data.description,color:data.color,isActive:data.is_active,sortOrder:data.sort_order,createdAt:data.created_at,updatedAt:data.updated_at}}):NextResponse.json({error:'Category not found'},{status:404});
  }
  const category=store.updateCategory(String(body.id),body.updates??{});return category?NextResponse.json({category}):NextResponse.json({error:'Category not found'},{status:404});
}
export async function DELETE(request: Request) {
  const user=await currentUser();if(user?.role!=='admin')return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('categories').update({is_active:false,updated_at:new Date().toISOString()}).eq('id',String(body.id)).select('id').maybeSingle();return error?NextResponse.json({error:error.message},{status:409}):data?NextResponse.json({deleted:true}):NextResponse.json({error:'Category not found'},{status:404});}return NextResponse.json({deleted:store.deleteCategory(String(body.id))});
}
