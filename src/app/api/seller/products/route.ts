import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { mapSupabaseProduct, type SupabaseProduct } from '@/data-access/catalog';
import type { PublicInsert } from '@/types/supabase';
import type { Product } from '@/types';
import crypto from 'node:crypto';

const productColumns = [
  'id', 'slug', 'title', 'tagline', 'description', 'category_id', 'category_tag', 'subcategory',
  'creator_profile_id', 'seller_id', 'price_vnd', 'price_usd', 'original_price_vnd', 'original_price_usd',
  'is_free', 'price_model', 'thumbnail_url', 'gallery_urls', 'preview_video_url', 'tags', 'formats',
  'software', 'file_size_text', 'version', 'license', 'rating', 'review_count', 'download_count',
  'featured', 'trending', 'grid_span', 'status', 'font_sample_text', 'font_family_name', 'icon_count',
  'svg_vector_code', 'psd_layers_count', 'resolution', 'dimensions', 'color_palette', 'created_at', 'updated_at',
  'categories(name,slug)', 'creator_profiles(id,slug,name,handle,avatar_url)',
].join(',');

function textList(value: unknown, maxItems = 20): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean).slice(0, maxItems);
  if (typeof value === 'string') return value.split(',').map((item) => item.trim()).filter(Boolean).slice(0, maxItems);
  return [];
}

function slugify(value: string) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
}

function jsonProduct(userId: string, body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const isFree = body.isFree === true;
  const priceVnd = isFree ? 0 : Number(body.priceVnd ?? 0);
  const priceUsd = isFree ? 0 : Number(body.priceUsd ?? 0);
  const category = store.getCategories().find((item) => item.id === body.categoryId && item.isActive);
  if (!title || title.length > 160 || !description || description.length > 20000 || !category) return null;
  if (!Number.isFinite(priceVnd) || priceVnd < 0 || !Number.isFinite(priceUsd) || priceUsd < 0 || (!isFree && priceVnd === 0 && priceUsd === 0)) return null;
  return store.createSellerProduct(userId, {
    title,
    description,
    category: category.name as Product['category'],
    categoryId: category.id,
    categoryTag: typeof body.categoryTag === 'string' ? body.categoryTag.trim() : category.name,
    subcategory: typeof body.subcategory === 'string' ? body.subcategory.trim() : undefined,
    tagline: typeof body.tagline === 'string' ? body.tagline.trim().slice(0, 160) : description.slice(0, 120),
    isFree,
    priceModel: isFree ? 'free' : 'pro',
    price: { vnd: priceVnd.toLocaleString('vi-VN'), usd: priceUsd.toFixed(2), rawVnd: priceVnd, rawUsd: priceUsd },
    tags: textList(body.tags),
    formats: textList(body.formats),
    software: textList(body.software),
    license: typeof body.license === 'string' ? body.license.trim().slice(0, 100) : 'Commercial Use',
    fileSize: typeof body.fileSize === 'string' ? body.fileSize.trim().slice(0, 80) : '',
    status: 'draft',
  });
}

export async function GET() {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) return NextResponse.json({ error: 'Cần quyền seller để quản lý sản phẩm.' }, { status: 403 });

  if (!isSupabaseConfigured()) {
    const products = store.getSellerProducts(user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return NextResponse.json({ products, source: 'json-store' }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from('products').select(productColumns).eq('seller_id', user.id).order('created_at', { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: 'Không thể tải danh sách sản phẩm.' }, { status: 503 });
  return NextResponse.json({ products: (data ?? []).map((row) => mapSupabaseProduct(row as unknown as SupabaseProduct)), source: 'supabase' }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) return NextResponse.json({ error: 'Cần quyền seller để tạo sản phẩm.' }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Dữ liệu sản phẩm không hợp lệ.' }, { status: 400 });

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const isFree = body.isFree === true;
  const priceVnd = isFree ? 0 : Number(body.priceVnd ?? 0);
  const priceUsd = isFree ? 0 : Number(body.priceUsd ?? 0);
  if (!title || title.length > 160) return NextResponse.json({ error: 'Tên sản phẩm cần có từ 1 đến 160 ký tự.' }, { status: 422 });
  if (!description || description.length > 20000) return NextResponse.json({ error: 'Mô tả cần có từ 1 đến 20.000 ký tự.' }, { status: 422 });
  if (!Number.isFinite(priceVnd) || priceVnd < 0 || !Number.isFinite(priceUsd) || priceUsd < 0 || (!isFree && priceVnd === 0 && priceUsd === 0)) return NextResponse.json({ error: 'Sản phẩm trả phí cần có ít nhất một mức giá hợp lệ.' }, { status: 422 });

  if (!isSupabaseConfigured()) {
    const product = jsonProduct(user.id, body);
    return product ? NextResponse.json({ product, source: 'json-store' }, { status: 201 }) : NextResponse.json({ error: 'Danh mục không hoạt động hoặc dữ liệu sản phẩm không hợp lệ.' }, { status: 422 });
  }

  const categoryId = typeof body.categoryId === 'string' ? body.categoryId : '';
  const supabase = await createSupabaseServerClient();
  const [categoryResult, creatorResult] = await Promise.all([
    supabase.from('categories').select('id,name,slug').eq('id', categoryId).eq('is_active', true).maybeSingle(),
    supabase.from('creator_profiles').select('id,name,slug,handle').eq('user_id', user.id).maybeSingle(),
  ]);
  if (categoryResult.error || !categoryResult.data) return NextResponse.json({ error: 'Hãy chọn một danh mục đang hoạt động.' }, { status: 422 });
  if (creatorResult.error || !creatorResult.data) return NextResponse.json({ error: 'Tài khoản chưa có hồ sơ cửa hàng. Vui lòng liên hệ Admin.' }, { status: 409 });

  const productId = crypto.randomUUID();
  const baseSlug = slugify(title) || 'tai-nguyen';
  const row: PublicInsert<'products'> = {
    id: productId,
    slug: `${baseSlug}-${productId.slice(0, 8)}`,
    title,
    tagline: typeof body.tagline === 'string' ? body.tagline.trim().slice(0, 160) : description.slice(0, 120),
    description,
    category_id: categoryResult.data.id,
    category_tag: categoryResult.data.name,
    subcategory: typeof body.subcategory === 'string' && body.subcategory.trim() ? body.subcategory.trim().slice(0, 100) : null,
    creator_profile_id: creatorResult.data.id,
    seller_id: user.id,
    price_vnd: priceVnd,
    price_usd: priceUsd,
    is_free: isFree,
    price_model: isFree ? 'free' : 'pro',
    thumbnail_url: '',
    tags: textList(body.tags),
    formats: textList(body.formats),
    software: textList(body.software),
    file_size_text: typeof body.fileSize === 'string' ? body.fileSize.trim().slice(0, 80) : '',
    license: typeof body.license === 'string' && body.license.trim() ? body.license.trim().slice(0, 100) : 'Commercial Use',
    status: 'draft',
  };
  const { data, error } = await supabase.from('products').insert(row).select(productColumns).single();
  if (error) return NextResponse.json({ error: 'Không thể lưu bản nháp. Kiểm tra quyền cơ sở dữ liệu hoặc thử lại.' }, { status: 422 });
  return NextResponse.json({ product: mapSupabaseProduct(data as unknown as SupabaseProduct), source: 'supabase' }, { status: 201 });
}
