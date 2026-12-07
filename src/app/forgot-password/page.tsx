'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';

const cooldownStorageKey = 'designvault:password-reset-cooldown-until';

type ApiResult = {
  message?: string;
  error?: string;
  requestId?: string;
  cooldownSeconds?: number;
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [errorReference, setErrorReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      try {
        const savedUntil = Number(window.localStorage.getItem(cooldownStorageKey));
        if (savedUntil > Date.now()) setCooldownUntil(savedUntil);
        else window.localStorage.removeItem(cooldownStorageKey);
      } catch {
        // Storage can be disabled by browser privacy settings; in-memory cooldown still works.
      }
    }, 0);
    return () => window.clearTimeout(restoreTimer);
  }, []);

  useEffect(() => {
    if (!cooldownUntil) return;

    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remaining);
      if (!remaining) {
        try {
          window.localStorage.removeItem(cooldownStorageKey);
        } catch {
          // Storage is optional; the expired timer is cleared in component state.
        }
        setCooldownUntil(0);
      }
    };

    const firstTick = window.setTimeout(updateCountdown, 0);
    const timer = window.setInterval(updateCountdown, 1000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(timer);
    };
  }, [cooldownUntil]);

  const cooldownText = cooldownSeconds >= 60
    ? `${Math.floor(cooldownSeconds / 60)} phút ${cooldownSeconds % 60 ? `${cooldownSeconds % 60} giây` : ''}`.trim()
    : `${cooldownSeconds} giây`;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');
    setErrorReference('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const contentType = response.headers.get('content-type') ?? '';
      const rawBody = await response.text();
      let data: ApiResult | null = null;

      if (contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawBody) as ApiResult;
        } catch {
          data = null;
        }
      }

      if (!response.ok) {
        if (typeof data?.cooldownSeconds === 'number' && data.cooldownSeconds > 0) {
          const until = Date.now() + data.cooldownSeconds * 1000;
          try {
            window.localStorage.setItem(cooldownStorageKey, String(until));
          } catch {
            // Storage is optional; keep the cooldown for this page session.
          }
          setCooldownUntil(until);
          setCooldownSeconds(data.cooldownSeconds);
        }
        setErrorReference(data?.requestId ?? '');
        if (data?.error) throw new Error(data.error);
        if (!contentType.includes('application/json')) {
          throw new Error(`Máy chủ trả trang lỗi thay vì phản hồi API (${response.status}). Hãy dừng các server Next.js cũ và chạy lại dự án trong worktree DesignVault hiện tại.`);
        }
        throw new Error(`API đặt lại mật khẩu trả lỗi ${response.status} nhưng thiếu nội dung lỗi. Kiểm tra terminal Next.js để tìm lỗi.`);
      }

      if (!data) {
        throw new Error('API trả phản hồi không đúng định dạng. Hãy khởi động lại server Next.js trong worktree hiện tại.');
      }

      try {
        window.localStorage.removeItem(cooldownStorageKey);
      } catch {
        // Storage is optional; a successful request clears the in-memory cooldown below.
      }
      setCooldownUntil(0);
      setCooldownSeconds(0);
      setMessage(data.message ?? 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi.');
    } catch (cause) {
      setError(cause instanceof TypeError
        ? 'Không kết nối được tới ứng dụng. Kiểm tra terminal và đúng địa chỉ localhost đang chạy.'
        : cause instanceof Error ? cause.message : 'Không gửi được yêu cầu. Kiểm tra kết nối rồi thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageShell title="Đặt lại mật khẩu">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-[#8E8E93]">Nếu email tồn tại, Supabase sẽ gửi liên kết đặt lại mật khẩu.</p>
        <label className="block text-sm">
          Email
          <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-2" />
        </label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        {errorReference && <p className="text-xs text-[#8E8E93]">Mã đối chiếu: {errorReference}</p>}
        {message && <p role="status" className="text-sm text-emerald-300">{message}</p>}
        {cooldownSeconds > 0 && <p role="status" className="text-xs text-[#8E8E93]">Supabase đang giới hạn gửi email. Ứng dụng tạm chặn gửi lại trong {cooldownText}; thời gian này là hướng dẫn tạm tính, không bảo đảm quota sẽ hồi đúng lúc đó.</p>}
        <button disabled={loading || cooldownSeconds > 0} className="primary disabled:opacity-50">
          {loading ? 'Đang gửi…' : cooldownSeconds > 0 ? 'Vui lòng chờ' : 'Gửi yêu cầu'}
        </button>
        <Link href="/login" className="block text-sm text-[#A5B4FC]">Quay lại đăng nhập</Link>
      </form>
    </AuthPageShell>
  );
}
