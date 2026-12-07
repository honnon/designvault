import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { UI_STRINGS } from '@/constants/ui-strings';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function GET(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  const productId = (await params).productId;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('authorize_product_download', { p_product_id: productId });
    if (error) {
      const quotaError = error.message.toLowerCase().includes('quota');
      const missingError = error.code === 'P0002';
      const authorizationError = error.code === '42501';
      return NextResponse.json({
        error: quotaError ? UI_STRINGS.downloadQuotaExhausted : missingError ? 'Tệp sản phẩm chưa được tải lên.' : authorizationError ? 'Bạn chưa có quyền tải tài nguyên này.' : 'Hệ thống chưa sẵn sàng ghi nhận lượt tải.',
        cta: quotaError ? UI_STRINGS.buyDownloadPlan : undefined,
      }, { status: quotaError || authorizationError ? 403 : missingError ? 404 : 503 });
    }
    const row = Array.isArray(data) ? data[0] : data;
    const path = row?.storage_path;
    if (!path) return NextResponse.json({ error: 'Tệp sản phẩm chưa được tải lên.' }, { status: 404 });
    const { data: signed, error: storageError } = await supabase.storage.from('product-files').createSignedUrl(path, 60);
    if (storageError || !signed?.signedUrl) return NextResponse.json({ error: 'Không thể tạo liên kết tải xuống.' }, { status: 503 });
    let upstream: Response;
    try {
      upstream = await fetch(signed.signedUrl, { cache: 'no-store' });
    } catch {
      return NextResponse.json({ error: 'Không thể kết nối tới nơi lưu tệp.' }, { status: 502 });
    }
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel().catch(() => undefined);
      return NextResponse.json({ error: upstream.status === 404 ? 'Tệp sản phẩm chưa được tải lên.' : 'Không thể tải tệp sản phẩm.' }, { status: upstream.status === 404 ? 404 : 502 });
    }
    const { error: recordError } = await supabase.rpc('record_download', { p_user_id: user.id, p_product_id: productId });
    if (recordError) {
      await upstream.body.cancel().catch(() => undefined);
      const quotaError = recordError.message.toLowerCase().includes('quota');
      const authorizationError = recordError.code === '42501';
      return NextResponse.json({
        error: quotaError ? UI_STRINGS.downloadQuotaExhausted : authorizationError ? 'Bạn chưa có quyền tải tài nguyên này.' : 'Không thể ghi nhận lượt tải.',
        cta: quotaError ? UI_STRINGS.buyDownloadPlan : undefined,
      }, { status: quotaError || authorizationError ? 403 : 503 });
    }
    const extension = path.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) || 'bin';
    const safeProductId = productId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) || 'designvault-file';
    return new Response(upstream.body, { headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeProductId}.${extension}"`,
      'Cache-Control': 'private, no-store',
    } });
  }
  const product = store.getProduct(productId); if (!product) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  if (!store.hasEntitlement(user.id, product.id)) return NextResponse.json({ error: 'Bạn chưa có quyền tải tài nguyên này.' }, { status: 403 });
  const quota = store.getQuota(user.id); if (quota.downloadsUsed >= quota.downloadLimit) return NextResponse.json({ error: UI_STRINGS.downloadQuotaExhausted, cta: UI_STRINGS.buyDownloadPlan }, { status: 403 });
  const record = store.recordDownload(user.id, product.id); if (!record) return NextResponse.json({ error: 'Không thể ghi nhận lượt tải.' }, { status: 500 });
  return new Response(`DESIGNVAULT DEVELOPMENT DOWNLOAD\nProduct: ${product.title}\nProduct ID: ${product.id}\nDownload record: ${record.id}\n\nThis is a protected local development response. Replace with private object storage in production.`, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="${product.id}.txt"` } });
}
