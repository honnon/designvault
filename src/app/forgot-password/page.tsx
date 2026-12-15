'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import motion from './PasswordResetMotion.module.css';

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
  const [cooldownTotal, setCooldownTotal] = useState(60);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      try {
        const savedUntil = Number(window.localStorage.getItem(cooldownStorageKey));
        if (savedUntil > Date.now()) { setCooldownUntil(savedUntil); setCooldownTotal(Math.max(60, Math.ceil((savedUntil - Date.now()) / 1000))); }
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

  function startCooldown(seconds: number) {
    const until = Date.now() + seconds * 1000;
    try { window.localStorage.setItem(cooldownStorageKey, String(until)); } catch { /* Browser storage is optional. */ }
    setCooldownUntil(until);
    setCooldownSeconds(seconds);
    setCooldownTotal(seconds);
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (loading || cooldownSeconds > 0) return;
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
          startCooldown(data.cooldownSeconds);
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

      startCooldown(60);
      setSent(true);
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
      <div className={motion.root}>
        {!sent ? <form onSubmit={submit} className={motion.form}>
          <p className={motion.description}>Nếu email tồn tại, Supabase sẽ gửi liên kết đặt lại mật khẩu.</p>
          <label htmlFor="reset-email" className={motion.label}>Email</label>
          <div className={motion.field}><input id="reset-email" required type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(''); }} aria-invalid={Boolean(error)} className={motion.input} placeholder="Địa chỉ email của bạn" /></div>
          {error && <p role="alert" className={motion.error}>{error}</p>}
          {errorReference && <p className={motion.muted}>Mã đối chiếu: {errorReference}</p>}
          {cooldownSeconds > 0 && <p role="status" className={motion.muted}>Có thể thử lại sau {cooldownText}. Đồng hồ này không bảo đảm hạn mức gửi email của Supabase đã hồi.</p>}
          <button type="submit" disabled={loading || cooldownSeconds > 0} className={motion.sendButton}>{loading ? 'Đang gửi yêu cầu…' : cooldownSeconds > 0 ? 'Vui lòng chờ' : 'Gửi liên kết đặt lại'}</button>
          {loading && <span className={motion.plane} aria-hidden="true"><svg viewBox="0 0 30 30"><path d="M3 14.2 27 4l-7.6 21.6-5.4-6.2z"/><path d="M14 19.4 27 4 11.2 17.6l1.6 6.4z"/></svg></span>}
        </form> : <section className={motion.sentPanel} aria-label="Đã gửi yêu cầu đặt lại mật khẩu">
          <svg className={motion.envelope} viewBox="0 0 72 60" aria-hidden="true"><rect className={motion.envelopeBack} x="6" y="16" width="60" height="40" rx="6"/><g className={motion.envelopeLetter}><rect x="14" y="6" width="44" height="34" rx="4"/><path d="M21 15h22M21 21h30M21 27h18"/></g><path className={motion.envelopeFront} d="M6 22v28a6 6 0 0 0 6 6h48a6 6 0 0 0 6-6V22L38.6 40.6a4.5 4.5 0 0 1-5.2 0z"/><path className={motion.envelopeFlap} d="M8 17.5c-1.2-.9-.6-1.5.9-1.5h54.2c1.5 0 2.1.6.9 1.5L38.4 37a4 4 0 0 1-4.8 0z"/></svg>
          <h2>Kiểm tra email của bạn</h2>
          <p className={motion.address}>{email} <button type="button" onClick={() => { setSent(false); setMessage(''); }}>Đổi email</button></p>
          <p role="status" className={motion.muted}>{message}</p>
          {error && <p role="alert" className={motion.error}>{error}</p>}
          {errorReference && <p className={motion.muted}>Mã đối chiếu: {errorReference}</p>}
          <button type="button" disabled={loading || cooldownSeconds > 0} onClick={() => void submit()} className={motion.resendButton}>
            <span className={motion.countdownRing} aria-hidden="true"><svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="10"/><circle cx="13" cy="13" r="10" style={{ strokeDashoffset: cooldownSeconds > 0 ? 62.8 * (1 - cooldownSeconds / cooldownTotal) : 0 }}/></svg><span>{cooldownSeconds || '↻'}</span></span>
            {loading ? 'Đang gửi lại…' : cooldownSeconds > 0 ? `Gửi lại sau ${cooldownText}` : 'Gửi lại liên kết'}
          </button>
        </section>}
        <Link href="/login" className={motion.backLink}>Quay lại đăng nhập</Link>
      </div>
    </AuthPageShell>
  );
}
