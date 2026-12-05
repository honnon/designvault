'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import { useAuth } from '@/context/AuthContext';
import { hasSupabaseAuthConfig, isDevelopmentMockAuthEnabled, safeReturnTo } from '@/services/developmentMockAuthAdapter';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function UserLoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}>
      <UserLoginForm />
    </Suspense>
  );
}

function UserLoginForm() {
  const { login, loginDemo } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const requestedReturnTo = params.get('returnTo');
  const destination = safeReturnTo(requestedReturnTo);
  const googleError = params.get('authError');
  const registerHref = requestedReturnTo ? `/register?returnTo=${encodeURIComponent(destination)}` : '/register';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailError = emailTouched && !validEmail(email) ? (email.trim() ? 'Vui lòng nhập email hợp lệ.' : 'Vui lòng nhập email.') : '';
  const passwordError = passwordTouched && !password ? 'Vui lòng nhập mật khẩu.' : '';
  const canSubmit = validEmail(email) && password.length > 0 && !loading;
  const googleErrorMessage: Record<string, string> = {
    google_supabase_not_configured: 'Đăng nhập Google chưa được cấu hình với Supabase.',
    google_provider_not_configured: 'Google chưa được bật trong Supabase Auth.',
    google_email_unverified: 'Không xác minh được email Google. Hãy thử tài khoản khác.',
    google_profile_missing: 'Tài khoản Google chưa có hồ sơ trong hệ thống. Hãy liên hệ quản trị viên.',
    google_account_locked: 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    google_admin_not_allowed: 'Tài khoản quản trị viên cần đăng nhập bằng email và mật khẩu.',
    google_login_failed: 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.',
  };

  async function finishLogin(demo = false) {
    setError('');
    setLoading(true);
    try {
      const result = demo ? await loginDemo() : await login(email.trim(), password, 'user');
      if (!result.ok) {
        setError(result.error ?? 'Email hoặc mật khẩu không đúng.');
        return;
      }
      router.replace(destination);
    } catch {
      setError(isDevelopmentMockAuthEnabled
        ? 'Không thể hoàn tất đăng nhập trong môi trường phát triển. Vui lòng kiểm tra bộ nhớ trình duyệt và thử lại.'
        : 'Không thể kết nối để đăng nhập. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (!canSubmit) return;
    void finishLogin();
  }

  return (
    <AuthPageShell title="Đăng nhập Người dùng">
      <div className="mb-4 flex items-center justify-between rounded-xl border border-[#232328] bg-[#121215] px-4 py-2.5 text-xs text-[#8E8E93]">
        <span>Cổng đăng nhập: <strong>Thành viên & Sáng tạo</strong></span>
        <Link href="/login" className="text-[#6366F1] hover:underline">Đổi vai trò</Link>
      </div>

      <form onSubmit={submit} noValidate className="space-y-4">
        {googleErrorMessage[googleError ?? ''] && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{googleErrorMessage[googleError ?? '']}</p>}
        {hasSupabaseAuthConfig && <>
          <a href={`/api/auth/google?returnTo=${encodeURIComponent(destination)}`} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#393940] bg-[#17171B] px-4 text-sm font-semibold text-white hover:bg-[#202025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1]"><span aria-hidden="true" className="font-bold">G</span>Đăng nhập bằng Google</a>
          <div className="flex items-center gap-3 text-xs text-[#8E8E93]" aria-hidden="true"><span className="h-px flex-1 bg-[#29292F]" />hoặc tiếp tục bằng email<span className="h-px flex-1 bg-[#29292F]" /></div>
        </>}
        <div>
          <label htmlFor="user-login-email" className="mb-2 block text-sm font-medium">Email</label>
          <input
            id="user-login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => { setEmail(event.target.value); setError(''); }}
            onBlur={() => setEmailTouched(true)}
            placeholder="Ví dụ: nguyenvana@gmail.com"
            aria-invalid={Boolean(emailError)}
            aria-describedby={`user-login-email-help${emailError ? ' user-login-email-error' : ''}`}
            className={`field min-h-12 focus-visible:ring-2 focus-visible:ring-[#6366F1] ${emailError ? 'border-rose-500' : ''}`}
          />
          <p id="user-login-email-help" className="mt-1.5 text-xs text-[#8E8E93]">Nhập email đã đăng ký của bạn.</p>
          {emailError && <p id="user-login-email-error" className="mt-1 text-sm text-rose-300">{emailError}</p>}
        </div>

        <div>
          <label htmlFor="user-login-password" className="mb-2 block text-sm font-medium">Mật khẩu</label>
          <div className="flex gap-2">
            <input
              id="user-login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              onBlur={() => setPasswordTouched(true)}
              placeholder="Nhập mật khẩu"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'user-login-password-error' : undefined}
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
          {passwordError && <p id="user-login-password-error" className="mt-1 text-sm text-rose-300">{passwordError}</p>}
        </div>

        {error && (
          <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="primary min-h-12 w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1]"
        >
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>

        <div className="flex flex-wrap justify-between gap-3 text-sm text-[#B0B0B8]">
          <span>
            Chưa có tài khoản?{' '}
            <Link href={registerHref} className="text-white underline underline-offset-4">
              Đăng ký
            </Link>
          </span>
          <Link href="/forgot-password" className="text-white underline underline-offset-4">
            Quên mật khẩu?
          </Link>
        </div>

        {isDevelopmentMockAuthEnabled && (
          <div className="border-t border-[#232328] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">MÔI TRƯỜNG PHÁT TRIỂN · TÀI KHOẢN THỬ NGHIỆM</p>
            <button
              type="button"
              disabled={loading}
              onClick={() => void finishLogin(true)}
              className="mt-3 min-h-12 w-full rounded-xl border border-amber-300/40 px-4 py-3 text-sm font-semibold text-amber-100 hover:bg-amber-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-50"
            >
              Đăng nhập tài khoản demo
            </button>
            <p className="mt-2 text-xs text-[#8E8E93]">Không phải tài khoản khách hàng thật. Không dùng mật khẩu cá nhân.</p>
          </div>
        )}
      </form>
    </AuthPageShell>
  );
}
