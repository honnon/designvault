import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { mapSupabaseProduct } from '@/data-access/catalog';
import crypto from 'node:crypto';
import type { PublicInsert, PublicUpdate } from '@/types/supabase';
async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() {
  const user=await admin();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();const columns='id,slug,title,tagline,description,category_id,category_tag,subcategory,creator_profile_id,seller_id,price_vnd,price_usd,original_price_vnd,original_price_usd,is_free,price_model,thumbnail_url,gallery_urls,preview_video_url,tags,formats,software,file_size_text,version,license,rating,review_count,download_count,featured,trending,grid_span,status,font_sample_text,font_family_name,icon_count,svg_vector_code,psd_layers_count,resolution,dimensions,color_palette,created_at,updated_at,categories(name,slug),creator_profiles(id,slug,name,handle,avatar_url)';const {data,error}=await supabase.from('products').select(columns).order('created_at',{ascending:false});return error?NextResponse.json({error:'Could not load products.'},{status:503}):NextResponse.json({products:(data??[]).map(mapSupabaseProduct),source:'supabase'});
  }
  return NextResponse.json({ products: store.getProducts(), source: 'json-store' });
}
export async function POST(request: Request) {
  const user=await admin();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});const product=await request.json();if(!product?.title||!product?.categoryId||!product?.creatorProfileId)return NextResponse.json({error:'Product, category and creator are required.'},{status:422});
  if(isSupabaseConfigured()){
    const row:PublicInsert<'products'>={id:String(product.id??crypto.randomUUID()),slug:product.slug,title:product.title,tagline:product.tagline??'',description:product.description??'',category_id:product.categoryId,category_tag:product.categoryTag??null,subcategory:product.subcategory??null,creator_profile_id:product.creatorProfileId,seller_id:product.sellerId??null,price_vnd:product.price?.rawVnd??0,price_usd:product.price?.rawUsd??0,is_free:product.isFree??false,price_model:product.priceModel??'pro',thumbnail_url:product.thumbnail??'',gallery_urls:product.gallery??[],preview_video_url:product.previewVideo??null,tags:product.tags??[],formats:product.formats??[],software:product.software??[],file_size_text:product.fileSize??'',version:product.version??'1.0.0',license:product.license??'Commercial Use',status:product.status??'draft'};const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('products').insert(row).select('id').single();return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({product:{...product,id:data.id}},{status:201});
  }
  if (!product?.id || !product?.title || !product?.price) return NextResponse.json({ error: 'Invalid product' }, { status: 422 });
  return NextResponse.json({ product: store.createProduct({ ...product, createdAt: product.createdAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() }) }, { status: 201 });
}
export async function PATCH(request: Request) {
  const user = await admin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json();
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();
    if(body?.action==='moderate'){
      const status=body.status==='rejected'?'rejected':'published';const cols='id,slug,title,tagline,description,category_id,category_tag,subcategory,creator_profile_id,seller_id,price_vnd,price_usd,original_price_vnd,original_price_usd,is_free,price_model,thumbnail_url,gallery_urls,preview_video_url,tags,formats,software,file_size_text,version,license,rating,review_count,download_count,featured,trending,grid_span,status,font_sample_text,font_family_name,icon_count,svg_vector_code,psd_layers_count,resolution,dimensions,color_palette,created_at,updated_at,categories(name,slug),creator_profiles(id,slug,name,handle,avatar_url)';const {data,error}=await supabase.from('products').update({status,updated_at:new Date().toISOString()}).eq('id',body.id).select(cols).maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({product:mapSupabaseProduct(data)}):NextResponse.json({error:'Product not found'},{status:404});
    }
    const updates=body.updates??{};const row:PublicUpdate<'products'>={updated_at:new Date().toISOString()};if(updates.title!==undefined)row.title=updates.title;if(updates.description!==undefined)row.description=updates.description;if(updates.featured!==undefined)row.featured=updates.featured;if(updates.status!==undefined)row.status=updates.status;
    const cols='id,slug,title,tagline,description,category_id,category_tag,subcategory,creator_profile_id,seller_id,price_vnd,price_usd,original_price_vnd,original_price_usd,is_free,price_model,thumbnail_url,gallery_urls,preview_video_url,tags,formats,software,file_size_text,version,license,rating,review_count,download_count,featured,trending,grid_span,status,font_sample_text,font_family_name,icon_count,svg_vector_code,psd_layers_count,resolution,dimensions,color_palette,created_at,updated_at,categories(name,slug),creator_profiles(id,slug,name,handle,avatar_url)';const {data,error}=await supabase.from('products').update(row).eq('id',body.id).select(cols).maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({product:mapSupabaseProduct(data)}):NextResponse.json({error:'Product not found'},{status:404});
  }
  if (body?.action === 'moderate') {
    const status = body?.status === 'rejected' ? 'rejected' : 'published';
    const product = store.moderateProduct(body.id, status, body.reason);
    return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  const product = store.updateProduct(body.id, body.updates);
  return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
}
export async function DELETE(request: Request) { const user=await admin();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json();if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('products').update({status:'archived',updated_at:new Date().toISOString()}).eq('id',body.id).select('id').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({ok:true}):NextResponse.json({error:'Product not found'},{status:404});}store.deleteProduct(body.id);return NextResponse.json({ok:true}); }
