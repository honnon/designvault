import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import crypto from 'node:crypto';
async function seller() { const user = await currentUser(); return user && (user.role === 'seller' || user.role === 'admin') ? user : undefined; }
export async function GET() {
  const user=await seller();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});
  if(isSupabaseConfigured()){
    const supabase=await createSupabaseServerClient();let query=supabase.from('products').select('id,slug,title,tagline,description,category_id,category_tag,creator_profile_id,seller_id,price_vnd,price_usd,is_free,price_model,thumbnail_url,rating,review_count,download_count,featured,trending,status,created_at,updated_at').order('created_at',{ascending:false});
    if(user.role!=='admin')query=query.eq('seller_id',user.id);
    const {data,error}=await query;return error?NextResponse.json({error:'Could not load seller products.'},{status:503}):NextResponse.json({products:(data??[]).map((p)=>({id:p.id,title:p.title,slug:p.slug,description:p.description,featured:p.status==='published',sellerId:p.seller_id,status:p.status,price:{vnd:Number(p.price_vnd).toLocaleString('vi-VN'),usd:Number(p.price_usd).toFixed(2),rawVnd:Number(p.price_vnd),rawUsd:Number(p.price_usd)},thumbnail:p.thumbnail_url,createdAt:p.created_at,updatedAt:p.updated_at}))});
  }
  return NextResponse.json({ products: store.getSellerProducts(user.id) });
}
export async function POST(request: Request) {
  const user=await seller();if(!user)return NextResponse.json({error:'Forbidden'},{status:403});const body=await request.json().catch(()=>null);const title=typeof body?.title==='string'?body.title.trim():'';const description=typeof body?.description==='string'?body.description.trim():'';
  if(!title||title.length>160||description.length>20000)return NextResponse.json({error:'Thông tin sản phẩm không hợp lệ.'},{status:422});
  const isFree=body?.isFree!==false;const priceVnd=isFree?0:Number(body?.priceVnd??0);const priceUsd=isFree?0:Number(body?.priceUsd??0);
  if(!Number.isFinite(priceVnd)||priceVnd<0||!Number.isFinite(priceUsd)||priceUsd<0||(!isFree&&priceVnd===0&&priceUsd===0))return NextResponse.json({error:'Giá sản phẩm không hợp lệ.'},{status:422});
  if(isSupabaseConfigured()){
    if(!title)return NextResponse.json({error:'Product title is required.'},{status:422});const supabase=await createSupabaseServerClient();
    const [{data:creator},{data:category}]=await Promise.all([supabase.from('creator_profiles').select('id').eq('user_id',user.id).maybeSingle(),supabase.from('categories').select('id').eq('is_active',true).order('sort_order').limit(1).maybeSingle()]);
    if(!creator||!category)return NextResponse.json({error:'Tài khoản seller hoặc danh mục mặc định chưa được thiết lập.'},{status:409});
    const slug=`${title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'product'}-${crypto.randomUUID().slice(0,8)}`;
    const {data,error}=await supabase.from('products').insert({slug,title,tagline:description.slice(0,80),description,category_id:category.id,creator_profile_id:creator.id,seller_id:user.id,price_vnd:priceVnd,price_usd:priceUsd,is_free:isFree,price_model:isFree?'free':'pro',thumbnail_url:'',status:'draft',license:'Commercial Use'}).select('id,slug,title,description,status').single();
    return error?NextResponse.json({error:error.message},{status:422}):NextResponse.json({product:data},{status:201});
  }
  try { return NextResponse.json({ product: store.createSellerProduct(user.id, { ...body, category: 'Icon', isFree, priceModel: isFree ? 'free' : 'pro', price: { vnd: priceVnd.toLocaleString('vi-VN'), usd: priceUsd.toFixed(2), rawVnd: priceVnd, rawUsd: priceUsd } }) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid product' }, { status: 422 }); }
}
