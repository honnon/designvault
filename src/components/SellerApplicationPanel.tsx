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
  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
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
        body: JSON.stringify({ fullName, nationalId, bankName, bankAccountNumber, bankAccountHolder, specialty, bio, portfolioUrl, acceptTerms }),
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

    {canSubmit && <form onSubmit={submit} className="space-y-8 rounded-3xl border border-[#232328] bg-[#121215] p-5 shadow-[0_20px_65px_rgba(0,0,0,.16)] sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#67D9E8]">HỒ SƠ CỘNG TÁC</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{application?.status === 'rejected' ? 'Cập nhật hồ sơ Seller' : 'Bắt đầu bán trên DesignVault'}</h2></div><p className="max-w-xs text-sm leading-6 text-[#A1A1AA]">Hồ sơ được xét duyệt trước khi tài khoản có quyền đăng sản phẩm.</p></div>

      <section aria-labelledby="seller-identity"><div className="mb-5 flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-[#6366F1]/20 text-xs font-bold text-[#C7D2FE]">01</span><h3 id="seller-identity" className="text-lg font-bold">Thông tin cá nhân</h3></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Họ và tên theo CCCD<input required autoComplete="name" minLength={3} maxLength={120} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nguyễn Văn A" className="field mt-2" /></label>
        <label className="block text-sm font-medium">Số CCCD<input required inputMode="numeric" pattern="[0-9]{12}" maxLength={12} value={nationalId} onChange={(event) => setNationalId(event.target.value.replace(/\D/g, ''))} placeholder="12 chữ số" className="field mt-2" /></label>
      </div><p className="mt-3 text-xs leading-5 text-[#8E8E93]">Chỉ bộ phận xét duyệt được xem thông tin định danh này.</p></section>

      <section aria-labelledby="seller-bank" className="border-t border-white/10 pt-7"><div className="mb-5 flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-[#6366F1]/20 text-xs font-bold text-[#C7D2FE]">02</span><h3 id="seller-bank" className="text-lg font-bold">Tài khoản nhận tiền</h3></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Tên ngân hàng<input required maxLength={100} value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="Ví dụ: Vietcombank" className="field mt-2" /></label>
        <label className="block text-sm font-medium">Số tài khoản<input required inputMode="numeric" pattern="[0-9]{6,19}" maxLength={19} value={bankAccountNumber} onChange={(event) => setBankAccountNumber(event.target.value.replace(/\D/g, ''))} placeholder="6–19 chữ số" className="field mt-2" /></label>
        <label className="block text-sm font-medium sm:col-span-2">Tên chủ tài khoản<input required maxLength={120} value={bankAccountHolder} onChange={(event) => setBankAccountHolder(event.target.value)} placeholder="Như trên tài khoản ngân hàng" className="field mt-2" /></label>
      </div></section>

      <section aria-labelledby="seller-brand" className="border-t border-white/10 pt-7"><div className="mb-5 flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-full bg-[#6366F1]/20 text-xs font-bold text-[#C7D2FE]">03</span><h3 id="seller-brand" className="text-lg font-bold">Thương hiệu sáng tạo</h3></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Lĩnh vực<input required minLength={2} maxLength={100} value={specialty} onChange={(event) => setSpecialty(event.target.value)} placeholder="Ví dụ: icon, font, mockup" className="field mt-2" /></label>
        <label className="block text-sm font-medium">Portfolio <span className="text-xs font-normal text-[#8E8E93]">(không bắt buộc)</span><input type="url" maxLength={1000} value={portfolioUrl} onChange={(event) => setPortfolioUrl(event.target.value)} placeholder="https://…" className="field mt-2" /></label>
        <label className="block text-sm font-medium sm:col-span-2">Giới thiệu bản thân hoặc thương hiệu<textarea required minLength={20} maxLength={2000} rows={4} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Bạn tạo loại tài nguyên nào, dành cho ai và điều gì làm nên phong cách của bạn?" className="field mt-2 min-h-28" /></label>
      </div></section>

      <div className="border-t border-white/10 pt-6"><details className="rounded-2xl border border-white/10 p-4 text-sm"><summary className="cursor-pointer font-semibold">Xem điều khoản dành cho Seller</summary><div className="mt-4 space-y-2 leading-6 text-[#A1A1AA]"><p>Bạn xác nhận có quyền phân phối những tài nguyên mình đăng và chịu trách nhiệm về nội dung, giấy phép sử dụng và thông tin sản phẩm.</p><p>DesignVault xét duyệt hồ sơ và sản phẩm trước khi hiển thị. Thông tin định danh và tài khoản ngân hàng chỉ phục vụ xét duyệt, liên hệ và đối soát khi chức năng chi trả được triển khai.</p><p>Quyền Seller có thể bị tạm dừng nếu nội dung vi phạm quyền sở hữu hoặc thông tin khai báo không đúng.</p></div></details>
        <label className="mt-5 flex items-start gap-3 text-sm leading-6"><input type="checkbox" required checked={acceptTerms} onChange={(event) => setAcceptTerms(event.target.checked)} className="mt-1 size-4 accent-[#818CF8]" /><span>Tôi đã đọc và đồng ý với điều khoản dành cho Seller.</span></label>
        <button type="submit" disabled={saving || !acceptTerms || specialty.trim().length < 2} className="primary mt-6 min-h-12 w-full disabled:cursor-wait disabled:opacity-50 sm:w-auto sm:px-10">{saving ? 'Đang gửi…' : 'Gửi hồ sơ xét duyệt →'}</button>
      </div>
    </form>}
  </div>;
}
