'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthPageShell from '@/components/AuthPageShell';
import { useAuth } from '@/context/AuthContext';
import { hasSupabaseAuthConfig, isDevelopmentMockAuthEnabled, isLocalJsonAuthEnabled, safeReturnTo } from '@/services/developmentMockAuthAdapter';
import { clearAuthBrowserState, clearPendingConfirmation, getPendingConfirmation, getPersistedAuthCooldownSeconds, persistAuthCooldownSeconds, savePendingConfirmation } from '@/services/auth-browser-state';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}>
      <UnifiedLoginPage />
    </Suspense>
  );
}

function UnifiedLoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const requestedReturnTo = params.get('returnTo');
  const destination = safeReturnTo(requestedReturnTo);
  const authError = params.get('authError');
  const confirmed = params.get('confirmed') === '1';
  const registerHref = requestedReturnTo ? `/register?returnTo=${encodeURIComponent(destination)}` : '/register';
  const authUnavailable = !hasSupabaseAuthConfig && !isDevelopmentMockAuthEnabled && !isLocalJsonAuthEnabled;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [authStateRestored, setAuthStateRestored] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCooldownSeconds(getPersistedAuthCooldownSeconds());
      if (confirmed && !authError) {
        clearAuthBrowserState();
      } else {
        const pending = getPendingConfirmation();
        if (pending) {
          setEmail(pending.email);
          setCanResendConfirmation(true);
        } else if (authError) {
          setCanResendConfirmation(true);
        }
      }
      setAuthStateRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authError, confirmed]);

  useEffect(() => {
    if (!authStateRestored) return;
    persistAuthCooldownSeconds(cooldownSeconds);
  }, [authStateRestored, cooldownSeconds]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const emailError = emailTouched && !validEmail(email) ? (email.trim() ? 'Vui lòng nhập email hợp lệ.' : 'Vui lòng nhập email.') : '';
  const passwordError = passwordTouched && !password ? 'Vui lòng nhập mật khẩu.' : '';
  const canSubmit = authStateRestored && !authUnavailable && validEmail(email) && password.length > 0 && !loading;
  const cooldownText = cooldownSeconds >= 60
    ? `${Math.floor(cooldownSeconds / 60)} phút ${cooldownSeconds % 60 ? `${cooldownSeconds % 60} giây` : ''}`.trim()
    : `${cooldownSeconds} giây`;

  async function finishLogin() {
    setError('');
    setNotice('');
    setCanResendConfirmation(false);
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (!result.ok || !result.user) {
        setError(result.error ?? 'Email hoặc mật khẩu không đúng.');
        setCanResendConfirmation(result.code === 'email_not_confirmed');
        if (result.code === 'email_not_confirmed') savePendingConfirmation(email, destination);
        if (result.cooldownSeconds) setCooldownSeconds(result.cooldownSeconds);
        return;
      }

      clearAuthBrowserState();

      const isAdmin = result.user.role === 'admin';
      const requestedAdminArea = destination === '/admin' || destination.startsWith('/admin/');
      const target = !requestedReturnTo
        ? (isAdmin ? '/admin' : '/explore')
        : isAdmin
          ? (destination === '/account' ? '/admin' : destination)
          : (requestedAdminArea ? '/explore' : destination);
      router.replace(target);
    } catch {
      setError('Không thể kết nối để đăng nhập. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    setError('');
    setNotice('');
    setResendingConfirmation(true);
    try {
      const response = await fetch('/api/auth/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), returnTo: destination }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (typeof data.cooldownSeconds === 'number') setCooldownSeconds(data.cooldownSeconds);
        throw new Error(data.error ?? 'Không thể gửi lại email xác nhận.');
      }
      setCooldownSeconds(60);
      setNotice(data.message ?? 'Nếu tài khoản cần xác nhận, email mới sẽ được gửi. Hãy dùng email mới nhất.');
      setCanResendConfirmation(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể gửi lại email xác nhận.');
    } finally {
      setResendingConfirmation(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (canSubmit) void finishLogin();
  }

  return (
    <AuthPageShell title="Đăng nhập">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-medium">Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => { setEmail(event.target.value); setError(''); setNotice(''); setCanResendConfirmation(Boolean(authError)); clearPendingConfirmation(); }}
            onBlur={() => setEmailTouched(true)}
            placeholder="Ví dụ: nguyenvana@gmail.com"
            aria-invalid={Boolean(emailError)}
            aria-describedby={`login-email-help${emailError ? ' login-email-error' : ''}`}
            className={`field min-h-12 focus-visible:ring-2 focus-visible:ring-[#6366F1] ${emailError ? 'border-rose-500' : ''}`}
          />
          <p id="login-email-help" className="mt-1.5 text-xs text-[#8E8E93]">Dùng email gắn với tài khoản của bạn.</p>
          {emailError && <p id="login-email-error" className="mt-1 text-sm text-rose-300">{emailError}</p>}
        </div>

        <div>
          <label htmlFor="login-password" className="mb-2 block text-sm font-medium">Mật khẩu</label>
          <div className="flex gap-2">
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); setNotice(''); }}
              onBlur={() => setPasswordTouched(true)}
              placeholder="Nhập mật khẩu"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'login-password-error' : undefined}
              className={`field min-h-12 focus-visible:ring-2 focus-visible:ring-[#6366F1] ${passwordError ? 'border-rose-500' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="min-h-12 shrink-0 rounded-xl border border-[#393940] px-3 text-xs text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6366F1]"
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </button>
          </div>
          {passwordError && <p id="login-password-error" className="mt-1 text-sm text-rose-300">{passwordError}</p>}
        </div>

        {error && <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        {authUnavailable && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Worktree này chưa có cấu hình Supabase Auth. Đăng nhập bị tắt để tránh dùng nhầm tài khoản JSON/mock. Thêm Project URL và Publishable Key vào `.env.local`, rồi khởi động lại dev server.</p>}
        {isDevelopmentMockAuthEnabled && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Đang ở chế độ demo local: đăng nhập không xác thực với Supabase.</p>}
        {authError && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{authError === 'expired-link' ? 'Liên kết xác nhận đã hết hạn hoặc đã được sử dụng. Hãy đăng ký lại hoặc gửi yêu cầu mới.' : authError === 'verification-failed' ? 'Máy chủ chưa xác minh được liên kết. Hãy kiểm tra cấu hình Supabase hoặc thử gửi lại email.' : 'Liên kết xác nhận không hợp lệ hoặc thiếu mã xác minh.'}</p>}
        {confirmed && !authError && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">Email đã được xác nhận. Bạn có thể đăng nhập bằng email và mật khẩu vừa đăng ký.</p>}

        <button type="submit" disabled={!canSubmit} className="primary min-h-12 w-full rounded-xl font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1]">
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>

        {canResendConfirmation && validEmail(email) && <button type="button" disabled={resendingConfirmation || cooldownSeconds > 0 || !hasSupabaseAuthConfig} onClick={() => void resendConfirmation()} className="min-h-11 w-full rounded-xl border border-white/20 px-4 text-sm text-white disabled:opacity-50">{resendingConfirmation ? 'Đang gửi lại…' : cooldownSeconds > 0 ? `Gửi lại sau ${cooldownText}` : 'Gửi lại email xác nhận'}</button>}
        {notice && <p role="status" aria-live="polite" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}

        <div className="flex flex-wrap justify-between gap-3 text-sm text-[#B0B0B8]">
          <span>Chưa có tài khoản? <Link href={registerHref} className="text-white underline underline-offset-4">Đăng ký</Link></span>
          <Link href="/forgot-password" className="text-white underline underline-offset-4">Quên mật khẩu?</Link>
        </div>
      </form>
    </AuthPageShell>
  );
}
