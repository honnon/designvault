'use client';

import { useState, Suspense, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthPageShell from '@/components/AuthPageShell';
import AuthEyeIcon from '@/components/AuthEyeIcon';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import motion from '@/components/AuthFormMotion.module.css';
import { useAuth } from '@/context/AuthContext';
import { hasSupabaseAuthConfig, safeReturnTo } from '@/services/developmentMockAuthAdapter';

const validPhone = (phone: string) => /^(?:0|\+84)[35789]\d{8}$/.test(phone.replace(/[\s().-]/g, ''));
const validPassword = (password: string) => password.length >= 8 && /\p{L}/u.test(password) && /\d/.test(password);

export default function RegisterPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><RegisterContent /></Suspense>;
}

function RegisterContent() {
  const params = useSearchParams();
  const destination = safeReturnTo(params.get('returnTo'));
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const phoneError = submitted && !validPhone(phone);
  const passwordError = submitted && !validPassword(password);
  const confirmationError = submitted && confirmation !== password;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setError('');
    if (!validPhone(phone) || !validPassword(password) || confirmation !== password || loading || !hasSupabaseAuthConfig) return;
    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone: phone.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Không thể tạo tài khoản.');
      const restored = await refreshUser();
      if (!restored) throw new Error('Tài khoản đã được tạo nhưng chưa mở được phiên đăng nhập. Hãy đăng nhập lại.');
      router.replace(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageShell title="Tạo tài khoản">
      <div className="space-y-6">
        <p className="text-sm leading-6 text-[#B0B0B8]">Chọn cách đăng ký phù hợp với bạn.</p>
        {hasSupabaseAuthConfig && <GoogleSignInButton returnTo={destination} label="Đăng ký bằng Google" />}
        <div className="flex items-center gap-3 text-xs text-[#8E8E93]" aria-hidden="true"><span className="h-px flex-1 bg-white/10" />hoặc dùng số điện thoại<span className="h-px flex-1 bg-white/10" /></div>
        <form onSubmit={submit} noValidate className={motion.form}>
          <div>
            <label htmlFor="register-phone" className="mb-2 block text-sm font-medium text-white">Số điện thoại</label>
            <input id="register-phone" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(event) => { setPhone(event.target.value); setError(''); }} placeholder="Ví dụ: 0912 345 678" aria-invalid={phoneError} aria-describedby={phoneError ? 'register-phone-error' : 'register-phone-help'} className={`field min-h-12 text-base ${phoneError ? 'border-rose-500' : ''}`} />
            {phoneError ? <p id="register-phone-error" className="mt-2 text-sm text-rose-300">Nhập số di động Việt Nam hợp lệ.</p> : <p id="register-phone-help" className="mt-2 text-xs text-[#8E8E93]">Số này sẽ dùng để đăng nhập. Không gửi mã SMS.</p>}
          </div>
          <div>
            <label htmlFor="register-password" className="mb-2 block text-sm font-medium text-white">Mật khẩu</label>
            <div className={motion.field}>
              <input id="register-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={(event) => { setPassword(event.target.value); setError(''); }} placeholder="Ít nhất 8 ký tự, gồm chữ và số" aria-invalid={passwordError} aria-describedby={passwordError ? 'register-password-error' : 'register-password-help'} className={`field min-h-12 pr-12 text-base ${passwordError ? 'border-rose-500' : ''}`} />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className={motion.eyeButton}><AuthEyeIcon visible={showPassword} /></button>
            </div>
            {passwordError ? <p id="register-password-error" className="mt-2 text-sm text-rose-300">Mật khẩu cần ít nhất 8 ký tự, gồm chữ và số.</p> : <p id="register-password-help" className="mt-2 text-xs text-[#8E8E93]">Dùng mật khẩu riêng cho tài khoản này.</p>}
          </div>
          <div>
            <label htmlFor="register-confirm" className="mb-2 block text-sm font-medium text-white">Xác nhận mật khẩu</label>
            <div className={motion.field}>
              <input id="register-confirm" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" required value={confirmation} onChange={(event) => { setConfirmation(event.target.value); setError(''); }} placeholder="Nhập lại mật khẩu" aria-invalid={confirmationError} aria-describedby={confirmationError ? 'register-confirm-error' : undefined} className={`field min-h-12 pr-12 text-base ${confirmationError ? 'border-rose-500' : ''}`} />
              <button type="button" onClick={() => setShowConfirmation((value) => !value)} aria-label={showConfirmation ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'} className={motion.eyeButton}><AuthEyeIcon visible={showConfirmation} /></button>
            </div>
            {confirmationError && <p id="register-confirm-error" className="mt-2 text-sm text-rose-300">Mật khẩu xác nhận chưa khớp.</p>}
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
          {!hasSupabaseAuthConfig && <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">Đăng ký hiện chưa khả dụng trong môi trường này.</p>}
          <button type="submit" disabled={loading || !hasSupabaseAuthConfig} className="primary min-h-12 w-full rounded-xl font-semibold disabled:opacity-50">{loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}</button>
        </form>
        <p className="border-t border-white/10 pt-5 text-sm text-[#B0B0B8]">Đã có tài khoản? <Link href={`/login?returnTo=${encodeURIComponent(destination)}`} className="font-semibold text-white underline underline-offset-4">Đăng nhập</Link></p>
      </div>
    </AuthPageShell>
  );
}
