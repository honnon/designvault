import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { mapSupabaseProduct } from '@/data-access/catalog';
import type { Product } from '@/types';
import type { PublicUpdate } from '@/types/supabase';
async function seller() { const user = await currentUser(); return user && ['seller', 'admin'].includes(user.role) ? user : undefined; }

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await seller();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const id = (await params).id;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const columns = 'id,slug,title,tagline,description,category_id,category_tag,subcategory,creator_profile_id,seller_id,price_vnd,price_usd,original_price_vnd,original_price_usd,is_free,price_model,thumbnail_url,gallery_urls,preview_video_url,tags,formats,software,file_size_text,version,license,rating,review_count,download_count,featured,trending,grid_span,status,font_sample_text,font_family_name,icon_count,svg_vector_code,psd_layers_count,resolution,dimensions,color_palette,created_at,updated_at,categories(name,slug),creator_profiles(id,slug,name,handle,avatar_url)';
    let query = supabase.from('products').select(columns).eq('id', id);
    if (user.role !== 'admin') query = query.eq('seller_id', user.id);
    const { data, error } = await query.maybeSingle();
    if (error) return NextResponse.json({ error: 'Could not load seller product.' }, { status: 503 });
    return data
      ? NextResponse.json({ product: mapSupabaseProduct(data) })
      : NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  const product = store.getProduct(id);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user=await seller();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});const id=(await params).id;const body=await request.json();
  if(body?.title!==undefined&&(typeof body.title!=='string'||!body.title.trim()||body.title.trim().length>160))return NextResponse.json({error:'Tên sản phẩm không hợp lệ.'},{status:422});
  if(body?.description!==undefined&&(typeof body.description!=='string'||body.description.length>20000))return NextResponse.json({error:'Mô tả sản phẩm không hợp lệ.'},{status:422});
  if(body?.is_free!==undefined&&typeof body.is_free!=='boolean')return NextResponse.json({error:'Loại sản phẩm không hợp lệ.'},{status:422});
  if(typeof body?.title==='string')body.title=body.title.trim();
  if(isSupabaseConfigured()){
    const updates:PublicUpdate<'products'>={updated_at:new Date().toISOString()};for(const key of ['title','description','tagline','thumbnail_url','price_vnd','price_usd','is_free','price_model','license','tags','formats'] as const)if(body[key]!==undefined)updates[key]=body[key];
    if (updates.is_free === true) { updates.price_vnd = 0; updates.price_usd = 0; updates.price_model = 'free'; }
    if (updates.is_free === false) updates.price_model = updates.price_model === 'premium' ? 'premium' : 'pro';
    if (updates.price_vnd !== undefined && (!Number.isFinite(Number(updates.price_vnd)) || Number(updates.price_vnd) < 0)) return NextResponse.json({ error: 'Giá VND không hợp lệ.' }, { status: 422 });
    if (updates.price_usd !== undefined && (!Number.isFinite(Number(updates.price_usd)) || Number(updates.price_usd) < 0)) return NextResponse.json({ error: 'Giá USD không hợp lệ.' }, { status: 422 });
    if (updates.is_free === false && Number(updates.price_vnd ?? 0) === 0 && Number(updates.price_usd ?? 0) === 0) return NextResponse.json({ error: 'Sản phẩm trả phí cần có giá lớn hơn 0.' }, { status: 422 });
    const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('products').update(updates).eq('id',id).select('id,title,description,status,price_vnd,price_usd').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({product:data}):NextResponse.json({error:'Product not found'},{status:404});
  }
  const product=store.getProduct(id);if(!product||(user.role!=='admin'&&product.sellerId!==user.id))return NextResponse.json({error:'Product not found'},{status:404});
  const isFree=body.is_free===undefined?product.isFree:Boolean(body.is_free);
  const nextPriceVnd=isFree?0:Number(body.price_vnd??product.price.rawVnd??0);
  const nextPriceUsd=isFree?0:Number(body.price_usd??product.price.rawUsd??0);
  if(!Number.isFinite(nextPriceVnd)||nextPriceVnd<0||!Number.isFinite(nextPriceUsd)||nextPriceUsd<0||(!isFree&&nextPriceVnd===0&&nextPriceUsd===0))return NextResponse.json({error:'Giá sản phẩm không hợp lệ.'},{status:422});
  const updates: Partial<Product>={title:body.title,description:body.description,isFree,priceModel:isFree?'free':'pro',price:{...product.price,rawVnd:nextPriceVnd,rawUsd:nextPriceUsd,vnd:nextPriceVnd.toLocaleString('vi-VN'),usd:nextPriceUsd.toFixed(2)}};
  return NextResponse.json({product:store.updateProduct(product.id,updates)});
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user=await currentUser();if(!user||!['seller','admin'].includes(user.role))return NextResponse.json({error:'Forbidden'},{status:403});const id=(await params).id;
  if(isSupabaseConfigured()){const supabase=await createSupabaseServerClient();const {data,error}=await supabase.from('products').update({status:'archived',updated_at:new Date().toISOString()}).eq('id',id).select('id').maybeSingle();return error?NextResponse.json({error:error.message},{status:422}):data?NextResponse.json({ok:true}):NextResponse.json({error:'Product not found'},{status:404});}
  const product=store.getProduct(id);if(!product||(user.role!=='admin'&&product.sellerId!==user.id))return NextResponse.json({error:'Product not found'},{status:404});store.deleteProduct(product.id);return NextResponse.json({ok:true});
}
