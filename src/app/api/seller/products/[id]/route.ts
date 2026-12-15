import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { mapSupabaseProduct, type SupabaseProduct } from '@/data-access/catalog';
import type { Product } from '@/types';
import type { PublicUpdate } from '@/types/supabase';

const productColumns = [
  'id', 'slug', 'title', 'tagline', 'description', 'category_id', 'category_tag', 'subcategory',
  'creator_profile_id', 'seller_id', 'price_vnd', 'price_usd', 'original_price_vnd', 'original_price_usd',
  'is_free', 'price_model', 'thumbnail_url', 'gallery_urls', 'preview_video_url', 'tags', 'formats',
  'software', 'file_size_text', 'version', 'license', 'rating', 'review_count', 'download_count',
  'featured', 'trending', 'grid_span', 'status', 'font_sample_text', 'font_family_name', 'icon_count',
  'svg_vector_code', 'psd_layers_count', 'resolution', 'dimensions', 'color_palette', 'created_at', 'updated_at',
  'categories(name,slug)', 'creator_profiles(id,slug,name,handle,avatar_url)',
].join(',');

async function seller() {
  const user = await currentUser();
  return user && ['seller', 'admin'].includes(user.role) ? user : undefined;
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await seller();
  if (!user) return NextResponse.json({ error: 'Cần quyền seller để quản lý sản phẩm.' }, { status: 403 });
  const id = (await params).id;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from('products').select(productColumns).eq('id', id);
    if (user.role !== 'admin') query = query.eq('seller_id', user.id);
    const { data, error } = await query.maybeSingle();
    if (error) return NextResponse.json({ error: 'Không thể tải sản phẩm.' }, { status: 503 });
    if (!data) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
    const storageOwnerId = (data as unknown as SupabaseProduct).seller_id ?? user.id;
    const { data: files } = await supabase.storage.from('product-files').list(`${storageOwnerId}/${id}`, { limit: 10 });
    return NextResponse.json({ product: mapSupabaseProduct(data as unknown as SupabaseProduct), hasDownloadFile: Boolean(files?.some((file) => file.name && !file.name.startsWith('.'))) }, { headers: { 'Cache-Control': 'private, no-store' } });
  }
  const product = store.getProduct(id);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  return NextResponse.json({ product }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await seller();
  if (!user) return NextResponse.json({ error: 'Cần quyền seller để quản lý sản phẩm.' }, { status: 403 });
  const id = (await params).id;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });

  if (body.action === 'submit_review') {
    if (!isSupabaseConfigured()) return NextResponse.json({ error: 'Gửi duyệt cần Supabase và Storage thật để kiểm tra tệp nguồn.' }, { status: 503 });
    {
      const supabase = await createSupabaseServerClient();
      const { data: product, error } = await supabase.from('products')
        .select('id,seller_id,title,description,thumbnail_url,is_free,price_vnd,price_usd,status')
        .eq('id', id).maybeSingle();
      if (error) return NextResponse.json({ error: 'Không thể kiểm tra sản phẩm trước khi gửi duyệt.' }, { status: 503 });
      if (!product || (user.role !== 'admin' && product.seller_id !== user.id)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
      if (!product.title.trim() || product.description.trim().length < 5 || !product.thumbnail_url.trim()) return NextResponse.json({ error: 'Cần có tên, mô tả và ảnh preview trước khi gửi duyệt.' }, { status: 422 });
      if (!product.is_free && Number(product.price_vnd) <= 0 && Number(product.price_usd) <= 0) return NextResponse.json({ error: 'Sản phẩm trả phí cần có giá lớn hơn 0.' }, { status: 422 });
      if (product.status === 'published') return NextResponse.json({ error: 'Sản phẩm đã xuất bản.' }, { status: 409 });

      const storagePath = `${product.seller_id}/${product.id}`;
      const { data: files, error: storageError } = await supabase.storage.from('product-files').list(storagePath, { limit: 10 });
      if (storageError) return NextResponse.json({ error: 'Không thể kiểm tra tệp sản phẩm. Hãy tải tệp nguồn lên trước.' }, { status: 503 });
      if (!files?.some((file) => file.name && !file.name.startsWith('.'))) return NextResponse.json({ error: 'Hãy tải ít nhất một tệp sản phẩm riêng tư lên trước khi gửi duyệt.' }, { status: 422 });

      let update = supabase.from('products').update({ status: 'pending', updated_at: new Date().toISOString() }).eq('id', id);
      if (user.role !== 'admin') update = update.eq('seller_id', user.id);
      const { data: updated, error: updateError } = await update.select('id,status').maybeSingle();
      if (updateError) return NextResponse.json({ error: 'Không thể gửi sản phẩm cho Admin duyệt.' }, { status: 422 });
      return updated ? NextResponse.json({ product: updated, message: 'Đã gửi sản phẩm cho Admin duyệt.' }) : NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
    }
  }

  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 160)) return NextResponse.json({ error: 'Tên sản phẩm không hợp lệ.' }, { status: 422 });
  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.trim().length < 5 || body.description.length > 20000)) return NextResponse.json({ error: 'Mô tả sản phẩm cần từ 5 đến 20.000 ký tự.' }, { status: 422 });
  if (body.is_free !== undefined && typeof body.is_free !== 'boolean') return NextResponse.json({ error: 'Loại sản phẩm không hợp lệ.' }, { status: 422 });
  if (body.subcategory !== undefined && (typeof body.subcategory !== 'string' || body.subcategory.length > 100)) return NextResponse.json({ error: 'Danh mục con không hợp lệ.' }, { status: 422 });
  if (body.license !== undefined && (typeof body.license !== 'string' || body.license.length > 100)) return NextResponse.json({ error: 'Giấy phép không hợp lệ.' }, { status: 422 });
  for (const key of ['tags', 'formats', 'software'] as const) {
    if (body[key] !== undefined && (!Array.isArray(body[key]) || body[key].length > 20 || body[key].some((value: unknown) => typeof value !== 'string' || value.length > 80))) return NextResponse.json({ error: 'Tags, định dạng hoặc phần mềm không hợp lệ.' }, { status: 422 });
  }

  if (isSupabaseConfigured()) {
    const updates: PublicUpdate<'products'> = { updated_at: new Date().toISOString() };
    for (const key of ['title', 'description', 'tagline', 'thumbnail_url', 'category_id', 'category_tag', 'subcategory', 'price_vnd', 'price_usd', 'is_free', 'price_model', 'license', 'tags', 'formats', 'software', 'file_size_text'] as const) {
      if (body[key] !== undefined) updates[key] = body[key] as never;
    }
    if (updates.is_free === true) { updates.price_vnd = 0; updates.price_usd = 0; updates.price_model = 'free'; }
    if (updates.is_free === false) updates.price_model = 'pro';
    if (updates.price_vnd !== undefined && (!Number.isFinite(Number(updates.price_vnd)) || Number(updates.price_vnd) < 0)) return NextResponse.json({ error: 'Giá VND không hợp lệ.' }, { status: 422 });
    if (updates.price_usd !== undefined && (!Number.isFinite(Number(updates.price_usd)) || Number(updates.price_usd) < 0)) return NextResponse.json({ error: 'Giá USD không hợp lệ.' }, { status: 422 });
    if (updates.is_free === false && Number(updates.price_vnd ?? 0) === 0 && Number(updates.price_usd ?? 0) === 0) return NextResponse.json({ error: 'Sản phẩm trả phí cần có ít nhất một giá lớn hơn 0.' }, { status: 422 });

    const supabase = await createSupabaseServerClient();
    if (typeof body.category_id === 'string') {
      const { data: category, error: categoryError } = await supabase.from('categories').select('id,name').eq('id', body.category_id).eq('is_active', true).maybeSingle();
      if (categoryError || !category) return NextResponse.json({ error: 'Danh mục không còn hoạt động. Hãy chọn danh mục khác.' }, { status: 422 });
      updates.category_id = category.id;
      updates.category_tag = category.name;
    }
    const { data: existing, error: existingError } = await supabase.from('products').select('id,status,seller_id').eq('id', id).maybeSingle();
    if (existingError) return NextResponse.json({ error: 'Không thể kiểm tra quyền chỉnh sửa sản phẩm.' }, { status: 503 });
    if (!existing || (user.role !== 'admin' && existing.seller_id !== user.id)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
    // Listing edits to a live product return it to review so unmoderated changes are not published immediately.
    if (existing.status === 'published') updates.status = 'pending';
    let query = supabase.from('products').update(updates).eq('id', id);
    if (user.role !== 'admin') query = query.eq('seller_id', user.id);
    const { data, error } = await query.select(productColumns).maybeSingle();
    if (error) return NextResponse.json({ error: 'Không thể lưu thay đổi sản phẩm.' }, { status: 422 });
    return data ? NextResponse.json({ product: mapSupabaseProduct(data as unknown as SupabaseProduct), reviewRequired: existing.status === 'published' }) : NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  }

  const product = store.getProduct(id);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  const selectedCategory = typeof body.category_id === 'string' ? store.getCategories().find((item) => item.id === body.category_id && item.isActive) : undefined;
  if (typeof body.category_id === 'string' && !selectedCategory) return NextResponse.json({ error: 'Danh mục không còn hoạt động. Hãy chọn danh mục khác.' }, { status: 422 });
  const isFree = body.is_free === undefined ? product.isFree : body.is_free === true;
  const priceVnd = isFree ? 0 : Number(body.price_vnd ?? product.price.rawVnd ?? 0);
  const priceUsd = isFree ? 0 : Number(body.price_usd ?? product.price.rawUsd ?? 0);
  if (!Number.isFinite(priceVnd) || priceVnd < 0 || !Number.isFinite(priceUsd) || priceUsd < 0 || (!isFree && priceVnd === 0 && priceUsd === 0)) return NextResponse.json({ error: 'Giá sản phẩm không hợp lệ.' }, { status: 422 });
  const updates: Partial<Product> = {
    title: typeof body.title === 'string' ? body.title.trim() : product.title,
    description: typeof body.description === 'string' ? body.description.trim() : product.description,
    categoryTag: typeof body.category_tag === 'string' ? body.category_tag : product.categoryTag,
    categoryId: selectedCategory?.id ?? product.categoryId,
    category: selectedCategory?.name as Product['category'] ?? product.category,
    subcategory: typeof body.subcategory === 'string' ? body.subcategory : product.subcategory,
    isFree,
    priceModel: isFree ? 'free' : 'pro',
    price: { ...product.price, rawVnd: priceVnd, rawUsd: priceUsd, vnd: priceVnd.toLocaleString('vi-VN'), usd: priceUsd.toFixed(2) },
    tags: Array.isArray(body.tags) ? body.tags.filter((item): item is string => typeof item === 'string') : product.tags,
    formats: Array.isArray(body.formats) ? body.formats.filter((item): item is string => typeof item === 'string') : product.formats,
    software: Array.isArray(body.software) ? body.software.filter((item): item is string => typeof item === 'string') : product.software,
    license: typeof body.license === 'string' ? body.license : product.license,
    status: product.status === 'published' ? 'pending' : product.status,
  };
  return NextResponse.json({ product: store.updateProduct(id, updates), reviewRequired: product.status === 'published' });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) return NextResponse.json({ error: 'Cần quyền seller để lưu trữ sản phẩm.' }, { status: 403 });
  const id = (await params).id;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from('products').update({ status: 'archived', updated_at: new Date().toISOString() }).eq('id', id);
    if (user.role !== 'admin') query = query.eq('seller_id', user.id);
    const { data, error } = await query.select('id').maybeSingle();
    return error ? NextResponse.json({ error: 'Không thể lưu trữ sản phẩm.' }, { status: 422 }) : data ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  }
  const product = store.getProduct(id);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  store.updateProduct(id, { status: 'archived' });
  return NextResponse.json({ ok: true });
}
