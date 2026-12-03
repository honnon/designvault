import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { UI_STRINGS } from '@/constants/ui-strings';
export async function GET(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await currentUser(); if (!user) return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  const product = store.getProduct((await params).productId); if (!product) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  if (!store.hasEntitlement(user.id, product.id)) return NextResponse.json({ error: 'Bạn chưa có quyền tải tài nguyên này.' }, { status: 403 });
  const quota = store.getQuota(user.id); if (quota.downloadsUsed >= quota.downloadLimit) return NextResponse.json({ error: UI_STRINGS.downloadQuotaExhausted, cta: UI_STRINGS.buyDownloadPlan }, { status: 403 });
  const record = store.recordDownload(user.id, product.id); if (!record) return NextResponse.json({ error: 'Không thể ghi nhận lượt tải.' }, { status: 500 });
  return new Response(`DESIGNVAULT DEVELOPMENT DOWNLOAD\nProduct: ${product.title}\nProduct ID: ${product.id}\nDownload record: ${record.id}\n\nThis is a protected local development response. Replace with private object storage in production.`, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="${product.id}.txt"` } });
}
