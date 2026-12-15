'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import type { Product } from '@/types';
import { UI_STRINGS } from '@/constants/ui-strings';

type DownloadHistoryItem = { productId: string; downloadedAt: string };

function getLatestDownloadByProduct(history: DownloadHistoryItem[]) {
  return history.reduce<Record<string, string>>((latest, item) => {
    if (!latest[item.productId]) latest[item.productId] = item.downloadedAt;
    return latest;
  }, {});
}

function DownloadsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number }>();
  const [lastDownloaded, setLastDownloaded] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/entitlements', { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(async (data) => {
        setQuota(data.quota);
        setLastDownloaded(getLatestDownloadByProduct(data.downloadHistory ?? []));
        const owned = await Promise.all(
          (data.entitlements ?? []).map((item: { productId: string }) =>
            fetch(`/api/products/${item.productId}`).then((response) => (response.ok ? response.json() : null))
          )
        );
        setProducts(owned.flatMap((item) => (item?.product ? [item.product] : [])));
      })
      .catch(() => setMessage('Không thể tải thư viện của bạn.'))
      .finally(() => setLoading(false));
  }, []);

  async function download(productId: string) {
    setMessage('');
    setDownloadingId(productId);
    try {
      const response = await fetch(`/api/download/${productId}`, { credentials: 'include' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setMessage(
          data.error === UI_STRINGS.downloadQuotaExhausted
            ? UI_STRINGS.downloadQuotaExhausted
            : data.error ?? 'Không thể tải tài nguyên.'
        );
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition');
      let filename = `${productId}.txt`;
      if (disposition && disposition.includes('filename=')) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match && match[1]) filename = match[1];
      }
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
      setMessage('Tải xuống thành công.');

      // Refresh server quota
      fetch('/api/entitlements', { credentials: 'include' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.quota) setQuota(data.quota);
          if (data?.downloadHistory) setLastDownloaded(getLatestDownloadByProduct(data.downloadHistory));
        })
        .catch(() => undefined);
    } catch {
      setMessage('Không thể kết nối máy chủ để tải xuống.');
    } finally {
      setDownloadingId(null);
    }
  }

  const remainingQuota = quota ? Math.max(0, quota.downloadLimit - quota.downloadsUsed) : 0;
  const isQuotaExhausted = quota ? quota.downloadsUsed >= quota.downloadLimit : false;

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-36">
        <h1 className="font-serif text-5xl font-bold">Thư viện tải xuống</h1>
        <p className="mt-3 text-[#8E8E93]">Tài nguyên sở hữu và quota được kiểm tra bởi server.</p>

        {quota && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm text-[#A5B4FC]">
              Quota: {remainingQuota} lượt còn lại ({quota.downloadsUsed}/{quota.downloadLimit} đã dùng)
            </span>
            {isQuotaExhausted && (
              <span className="rounded-full border border-rose-400/40 bg-rose-400/10 px-3 py-1 text-xs text-rose-300">
                {UI_STRINGS.downloadQuotaExhausted}
              </span>
            )}
          </div>
        )}

        {message && (
          <p className="mt-5 rounded-xl border border-[#6366F1]/40 bg-[#121215] p-4 text-sm text-[#A5B4FC]">
            {message}
          </p>
        )}

        {loading ? (
          <p className="mt-10 text-[#8E8E93]">Đang tải thư viện tài nguyên...</p>
        ) : !products.length && !message ? (
          <div className="mt-10 rounded-2xl border border-[#232328] p-16 text-center text-[#8E8E93]">
            Thư viện của bạn đang trống.
          </div>
        ) : (
          <div className="mt-10 space-y-4">
            {products.map((product) => (
              <div key={product.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#232328] bg-[#121215] p-4">
                <img src={product.thumbnail} alt={product.title} className="h-20 w-28 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">{product.title}</h2>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[#8E8E93]">
                    <span>{product.category} · {product.version} · {product.fileSize}</span>
                    <div className="flex flex-wrap gap-1.5 ml-1">
                      {(product.formats && product.formats.length > 0 ? product.formats : ['SVG']).map((fmt) => (
                        <span key={fmt} className="rounded-md border border-[#232328] bg-[#08080A] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#A5B4FC]">
                          {fmt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-[#06B6D4]">{UI_STRINGS.protectedDownload}</p>
                  {lastDownloaded[product.id] && (
                    <p className="mt-1 text-xs text-[#8E8E93]">Tải gần nhất: {new Date(lastDownloaded[product.id]).toLocaleString('vi-VN')}</p>
                  )}
                </div>
                <button
                  onClick={() => download(product.id)}
                  disabled={downloadingId === product.id || isQuotaExhausted}
                  className="rounded-full bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#A5B4FC] disabled:opacity-50"
                >
                  {downloadingId === product.id ? 'DOWNLOADING...' : 'DOWNLOAD'}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8">
          <Link href="/pricing" className="inline-block text-sm text-[#A5B4FC] hover:underline">
            {UI_STRINGS.buyDownloadPlan} →
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function DownloadsPage() {
  return (
    <RequireAuth>
      <DownloadsContent />
    </RequireAuth>
  );
}
