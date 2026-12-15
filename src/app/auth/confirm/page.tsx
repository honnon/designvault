'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import { clearAuthBrowserState } from '@/services/auth-browser-state';

type ConfirmationState = 'checking' | 'confirmed' | 'confirmed-without-profile' | 'error';

export default function ConfirmEmailPage() {
  const started = useRef(false);
  const [state, setState] = useState<ConfirmationState>('checking');
  const [message, setMessage] = useState('Đang xác nhận địa chỉ email của bạn…');

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function confirm() {
      const url = new URL(window.location.href);
      const fragment = new URLSearchParams(url.hash.slice(1));
      const errorCode = url.searchParams.get('error_code') ?? fragment.get('error_code');
      const errorDescription = url.searchParams.get('error_description') ?? fragment.get('error_description');
      const tokenHash = url.searchParams.get('token_hash');
      const type = url.searchParams.get('type');
      const code = url.searchParams.get('code');
      const accessToken = fragment.get('access_token');
      const refreshToken = fragment.get('refresh_token');

      // Email links and fragments can contain credentials. Remove them from
      // browser history before any network request or further navigation.
      url.hash = '';
      for (const key of ['token_hash', 'type', 'code', 'error', 'error_code', 'error_description']) {
        url.searchParams.delete(key);
      }
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);

      if (errorCode || errorDescription) {
        setMessage(errorCode === 'otp_expired'
          ? 'Liên kết đã hết hạn hoặc đã được sử dụng. Hãy gửi lại email xác nhận mới.'
          : 'Supabase không xác nhận được liên kết này. Hãy gửi lại email xác nhận mới.');
        setState('error');
        return;
      }

      const payload = tokenHash && (type === 'email' || type === 'signup')
        ? { token_hash: tokenHash, type }
        : code
          ? { code }
          : accessToken && refreshToken
            ? { access_token: accessToken, refresh_token: refreshToken }
            : null;
      if (!payload) {
        setMessage('Liên kết không có mã xác nhận. Hãy mở email mới nhất hoặc thử đăng nhập nếu email đã được xác nhận.');
        setState('error');
        return;
      }

      try {
        const response = await fetch('/api/auth/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          setMessage(typeof result.error === 'string' ? result.error : 'Không thể xác nhận email. Hãy gửi lại liên kết mới.');
          setState('error');
          return;
        }

        clearAuthBrowserState();
        let profile: Response;
        try {
          profile = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
        } catch {
          setMessage('Email đã được xác nhận, nhưng chưa kiểm tra được phiên đăng nhập. Hãy đăng nhập bằng email và mật khẩu vừa tạo.');
          setState('confirmed-without-profile');
          return;
        }
        if (profile.ok) {
          setMessage('Email đã được xác nhận và tài khoản của bạn đã sẵn sàng.');
          setState('confirmed');
        } else {
          setMessage('Email đã được xác nhận, nhưng phiên đăng nhập chưa sẵn sàng. Hãy đăng nhập bằng email và mật khẩu vừa tạo.');
          setState('confirmed-without-profile');
        }
      } catch {
        setMessage('Không thể kết nối máy chủ để xác nhận email. Hãy kiểm tra mạng rồi mở lại liên kết mới nhất.');
        setState('error');
      }
    }

    void confirm();
  }, []);

  return (
    <AuthPageShell title={state === 'checking' ? 'Đang xác nhận email' : state === 'error' ? 'Chưa xác nhận được' : 'Email đã xác nhận'}>
      <div className="space-y-5 text-sm text-[#B0B0B8]" role="status" aria-live="polite">
        <p>{message}</p>
        {state === 'confirmed' && <a href="/account" className="primary block min-h-12 rounded-xl px-5 py-3 text-center font-semibold">Vào tài khoản</a>}
        {state === 'confirmed-without-profile' && <Link href="/login?confirmed=1" className="primary block min-h-12 rounded-xl px-5 py-3 text-center font-semibold">Đăng nhập</Link>}
        {state === 'error' && <div className="flex flex-wrap gap-4"><Link href="/login" className="text-[#A5B4FC] underline underline-offset-4">Đăng nhập</Link><Link href="/register" className="text-[#A5B4FC] underline underline-offset-4">Gửi lại email</Link></div>}
      </div>
    </AuthPageShell>
  );
}
