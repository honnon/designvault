'use client';

import { FormEvent, useEffect, useState } from 'react';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';

type Profile = { id: string; slug: string; name: string; handle: string; bio: string; avatarUrl: string; location: string; featured: boolean };

export default function SellerProfilePage() { return <RequireSeller><ProfileContent /></RequireSeller>; }

function ProfileContent() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/seller/profile', { cache: 'no-store' }).then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Không thể tải hồ sơ cửa hàng.');
      return data.profile as Profile;
    }).then((value) => {
      setProfile(value); setName(value.name); setHandle(value.handle.replace(/^@+/, '')); setBio(value.bio); setLocation(value.location); setAvatarUrl(value.avatarUrl);
    }).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : 'Không thể tải hồ sơ cửa hàng.'))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage('');
    try {
      const response = await fetch('/api/seller/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, handle, bio, location, avatarUrl }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Không thể lưu hồ sơ cửa hàng.');
      setProfile(data.profile); setName(data.profile.name); setHandle(data.profile.handle.replace(/^@+/, '')); setMessage('Đã lưu hồ sơ cửa hàng.');
    } catch (reason) { setMessage(reason instanceof Error ? reason.message : 'Không thể lưu hồ sơ cửa hàng.'); }
    finally { setSaving(false); }
  }

  return <SellerStudioShell title="Hồ sơ cửa hàng" description="Thông tin cửa hàng gắn với tài khoản Seller đã được Admin duyệt; email đăng nhập của bạn không thay đổi.">
    {loading ? <p className="text-sm text-[#8E8E93]">Đang tải hồ sơ…</p> : !profile ? <div role="alert" className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-5 text-sm leading-6 text-amber-100">{message || 'Hồ sơ cửa hàng chưa được khởi tạo.'} Hãy liên hệ Admin để kiểm tra bước duyệt Seller.</div> : <form onSubmit={submit} className="max-w-3xl space-y-5 rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-7">
      <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-[#A1A1AA]">Đường dẫn cửa hàng: <span className="text-white">/creators/{profile.slug}</span></div>
      <label className="block text-sm">Tên cửa hàng<input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="field mt-2" /></label>
      <label className="block text-sm">Tên định danh<input required minLength={2} maxLength={40} value={handle} onChange={(event) => setHandle(event.target.value)} className="field mt-2" /><span className="mt-1 block text-xs text-[#8E8E93]">Dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.</span></label>
      <label className="block text-sm">Giới thiệu<textarea maxLength={2000} value={bio} onChange={(event) => setBio(event.target.value)} className="field mt-2 min-h-32" /></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">Địa điểm<input maxLength={120} value={location} onChange={(event) => setLocation(event.target.value)} className="field mt-2" /></label><label className="block text-sm">Ảnh đại diện URL<input type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://…" className="field mt-2" /><span className="mt-1 block text-xs text-[#8E8E93]">Chỉ nhận liên kết HTTPS; để trống để giữ ảnh hiện tại.</span></label></div>
      <button disabled={saving} className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-black disabled:opacity-50">{saving ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
    </form>}
    {message && profile && <p role="status" className="mt-4 text-sm text-cyan-200">{message}</p>}
  </SellerStudioShell>;
}
