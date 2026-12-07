import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { savePrivateUpload } from '@/server/storage';
import crypto from 'node:crypto';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicUpdate } from '@/types/supabase';
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const form = await request.formData();
  const productId = String(form.get('productId') ?? '');
  const requestedKind = form.get('kind');
  if (requestedKind !== null && requestedKind !== 'preview' && requestedKind !== 'product') return NextResponse.json({ error: 'Upload kind is invalid.' }, { status: 422 });
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'File is required' }, { status: 422 });
  if (isSupabaseConfigured()) {
    const isPreview=requestedKind==='preview';
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const privateTypes = new Map<string, { contentType: string; limitMb: number }>([
      ['jpg', { contentType: 'image/jpeg', limitMb: 5 }], ['jpeg', { contentType: 'image/jpeg', limitMb: 5 }],
      ['png', { contentType: 'image/png', limitMb: 5 }], ['webp', { contentType: 'image/webp', limitMb: 5 }],
      ['svg', { contentType: 'image/svg+xml', limitMb: 5 }], ['mp4', { contentType: 'video/mp4', limitMb: 50 }],
      ['mp3', { contentType: 'audio/mpeg', limitMb: 25 }], ['zip', { contentType: 'application/zip', limitMb: 250 }],
      ['otf', { contentType: 'font/otf', limitMb: 25 }], ['ttf', { contentType: 'font/ttf', limitMb: 25 }],
      ['woff', { contentType: 'font/woff', limitMb: 25 }], ['woff2', { contentType: 'font/woff2', limitMb: 25 }],
      ['psd', { contentType: 'image/vnd.adobe.photoshop', limitMb: 150 }], ['fig', { contentType: 'application/octet-stream', limitMb: 250 }],
    ]);
    const previewTypes = new Map<string, { contentType: string; limitMb: number }>([
      ['jpg', { contentType: 'image/jpeg', limitMb: 5 }], ['jpeg', { contentType: 'image/jpeg', limitMb: 5 }],
      ['png', { contentType: 'image/png', limitMb: 5 }], ['webp', { contentType: 'image/webp', limitMb: 5 }],
      ['mp4', { contentType: 'video/mp4', limitMb: 50 }],
    ]);
    const fileType = (isPreview ? previewTypes : privateTypes).get(extension);
    if (!fileType || file.size <= 0 || file.size > fileType.limitMb * 1024 * 1024) return NextResponse.json({ error: 'Định dạng tệp không được hỗ trợ hoặc vượt quá dung lượng cho phép.' }, { status: 422 });
    const supabase = await createSupabaseServerClient();
    const { data: ownedProduct } = await supabase.from('products').select('id,seller_id,thumbnail_url,gallery_urls').eq('id', productId).maybeSingle();
    if (!ownedProduct || (user.role !== 'admin' && ownedProduct.seller_id !== user.id)) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    const bucket=isPreview?'product-previews':'product-files';
    const objectPath = `${user.id}/${productId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(objectPath, file, { contentType: fileType.contentType, upsert: false });
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 422 });
    let publicUrl: string | undefined;
    let update: PublicUpdate<'products'>;
    if (isPreview) {
      publicUrl=supabase.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
      if (fileType.contentType.startsWith('video/')) {
        update = { preview_video_url: publicUrl };
      } else {
        const gallery = Array.isArray(ownedProduct.gallery_urls) ? ownedProduct.gallery_urls : [];
        update = {
          thumbnail_url: publicUrl,
          gallery_urls: [...new Set([...gallery, ...(ownedProduct.thumbnail_url ? [ownedProduct.thumbnail_url] : []), publicUrl])],
        };
      }
    } else {
      update={download_path:objectPath};
    }
    const { error: updateError } = await supabase.from('products').update(update).eq('id', productId);
    if (updateError) {
      await supabase.storage.from(bucket).remove([objectPath]);
      return NextResponse.json({ error: 'Tải tệp lên được nhưng không thể gắn với sản phẩm.' }, { status: 422 });
    }
    return NextResponse.json({ file: { path: objectPath, url:publicUrl, contentType: fileType.contentType, size: file.size, kind:isPreview?'preview':'product' } }, { status: 201 });
  }
  const product = store.getProduct(productId);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  try { return NextResponse.json({ file: await savePrivateUpload(file) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload rejected' }, { status: 422 }); }
}
