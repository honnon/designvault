'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

type SellerApplication = {
  id: string;
  portfolioUrl?: string | null;
  specialty: string;
  bio?: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  rejectionReason?: string | null;
  createdAt: string;
};

const statusCopy: Record<string, { title: string; text: string; color: string }> = {
  pending: { title: 'Đang chờ duyệt', text: 'Tài khoản vẫn dùng quyền thành viên trong lúc chờ.', color: 'border-amber-400/30 bg-amber-400/5 text-amber-200' },
  approved: { title: 'Đã duyệt', text: 'Seller Studio đã sẵn sàng.', color: 'border-emerald-400/30 bg-emerald-400/5 text-emerald-200' },
  rejected: { title: 'Cần cập nhật', text: 'Xem góp ý, chỉnh thông tin rồi gửi lại.', color: 'border-rose-400/30 bg-rose-400/5 text-rose-200' },
};

async function fetchSellerApplication(): Promise<SellerApplication | null> {
  const response = await fetch('/api/seller/application', { credentials: 'include', cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'Không thể tải yêu cầu seller.');
  return data.application as SellerApplication | null;
}

export default function SellerApplicationPanel() {
  const { refreshUser } = useAuth();
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadApplication() {
    try {
      const current = await fetchSellerApplication();
      setError('');
      setApplication(current);
      if (current?.status === 'approved') await refreshUser();
      if (current?.status === 'rejected') {
        setSpecialty(current.specialty ?? '');
        setBio(current.bio ?? '');
        setPortfolioUrl(current.portfolioUrl ?? '');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể kết nối máy chủ.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchSellerApplication()
      .then(async (current) => {
        if (!active) return;
        setApplication(current);
        if (current?.status === 'approved') await refreshUser();
        if (current?.status === 'rejected') {
          setSpecialty(current.specialty ?? '');
          setBio(current.bio ?? '');
          setPortfolioUrl(current.portfolioUrl ?? '');
        }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Không thể kết nối máy chủ.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshUser]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const response = await fetch('/api/seller/application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ specialty, bio, portfolioUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Không thể gửi yêu cầu seller.');
      setApplication(data.application as SellerApplication);
      setMessage('Đã gửi yêu cầu. Bạn có thể quay lại trang này để xem kết quả.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể kết nối máy chủ.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="mt-8 text-sm text-[#A1A1AA]">Đang tải trạng thái…</p>;

  const status = application ? statusCopy[application.status] : null;
  const canSubmit = !application || application.status === 'rejected';

  return <div className="mt-6 space-y-4 sm:mt-8 sm:space-y-5">
    {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 text-sm text-rose-200">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4 text-sm text-emerald-200">{message}</p>}
    {application && status && <section className={`rounded-2xl border p-5 ${status.color}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em]">Trạng thái yêu cầu</p>
      <h2 className="mt-2 text-xl font-semibold">{status.title}</h2>
      <p className="mt-2 max-w-2xl text-sm opacity-90">{status.text}</p>
      <p className="mt-3 text-xs opacity-75">Gửi ngày {new Date(application.createdAt).toLocaleDateString('vi-VN')}</p>
      {application.status === 'rejected' && application.rejectionReason && <p className="mt-3 text-sm">Góp ý của admin: {application.rejectionReason}</p>}
      {application.status === 'approved' && <Link href="/seller" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">Mở Seller Studio</Link>}
      {application.status === 'pending' && <button type="button" disabled={loading} onClick={() => { setError(''); setLoading(true); void loadApplication(); }} className="mt-4 inline-flex min-h-11 items-center rounded-full border border-current/30 px-5 text-sm font-semibold disabled:opacity-50">{loading ? 'Đang kiểm tra…' : 'Kiểm tra trạng thái'}</button>}
    </section>}

    {canSubmit && <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#232328] bg-[#121215] p-4 sm:space-y-5 sm:p-6">
      <div><h2 className="text-lg font-semibold sm:text-xl">{application?.status === 'rejected' ? 'Cập nhật yêu cầu' : 'Yêu cầu quyền Seller'}</h2>
      <p className="mt-1 text-sm leading-5 text-[#A1A1AA]">Admin duyệt trước khi bật quyền đăng sản phẩm.</p></div>
      <label className="block text-sm">Lĩnh vực<input required minLength={2} maxLength={100} value={specialty} onChange={(event) => setSpecialty(event.target.value)} placeholder="Ví dụ: icon, font, mockup" className="field mt-2" /></label>
      <label className="block text-sm">Portfolio <span className="text-xs text-[#8E8E93]">(không bắt buộc)</span><input type="url" maxLength={1000} value={portfolioUrl} onChange={(event) => setPortfolioUrl(event.target.value)} placeholder="https://…" className="field mt-2" /></label>
      <label className="block text-sm">Giới thiệu<textarea maxLength={2000} rows={4} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Mô tả ngắn về tài nguyên bạn tạo." className="field mt-2 min-h-28" /></label>
      <button type="submit" disabled={saving || specialty.trim().length < 2} className="primary min-h-11 disabled:cursor-wait disabled:opacity-50">{saving ? 'Đang gửi…' : 'Gửi yêu cầu'}</button>
    </form>}
  </div>;
}
