'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthPageShell from '@/components/AuthPageShell';
import AuthEyeIcon from '@/components/AuthEyeIcon';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import motion from '@/components/AuthFormMotion.module.css';
import { useAuth } from '@/context/AuthContext';
import { hasSupabaseAuthConfig, isDevelopmentMockAuthEnabled, isLocalJsonAuthEnabled, safeReturnTo } from '@/services/developmentMockAuthAdapter';
import { clearAuthBrowserState } from '@/services/auth-browser-state';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const validPhone = (phone: string) => /^(?:0|\+84)[35789]\d{8}$/.test(phone.replace(/[\s().-]/g, ''));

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
  const googleAuthErrors: Record<string, string> = {
    google_supabase_not_configured: 'Đăng nhập Google chưa được cấu hình với Supabase.',
    google_provider_not_configured: 'Google chưa được bật trong Supabase Auth.',
    google_email_unverified: 'Không xác minh được email Google. Hãy thử tài khoản khác.',
    google_profile_missing: 'Tài khoản Google chưa có hồ sơ trong hệ thống. Hãy liên hệ quản trị viên.',
    google_account_locked: 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    google_admin_not_allowed: 'Tài khoản quản trị viên cần đăng nhập bằng email và mật khẩu.',
    google_login_failed: 'Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.',
  };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  useEffect(() => {
    if (confirmed && !authError) clearAuthBrowserState();
  }, [authError, confirmed]);

  const emailError = emailTouched && !validEmail(email) && !validPhone(email) ? (email.trim() ? 'Nhập email hoặc số điện thoại hợp lệ.' : 'Vui lòng nhập email hoặc số điện thoại.') : '';
  const passwordError = passwordTouched && !password ? 'Vui lòng nhập mật khẩu.' : '';
  const canSubmit = !authUnavailable && (validEmail(email) || validPhone(email)) && password.length > 0 && !loading;

  async function finishLogin() {
    setError('');
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (!result.ok || !result.user) {
        setError(result.error ?? 'Thông tin đăng nhập không đúng.');
        return;
      }

      clearAuthBrowserState();
      setLoginSuccess(true);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await new Promise((resolve) => window.setTimeout(resolve, 480));
      }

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

  function submit(event: FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    setPasswordTouched(true);
    if (canSubmit) void finishLogin();
  }

  return (
    <AuthPageShell title="Đăng nhập">
      <form onSubmit={submit} noValidate className={motion.form}>
        {googleAuthErrors[authError ?? ''] && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{googleAuthErrors[authError ?? '']}</p>}
        {hasSupabaseAuthConfig && <>
          <GoogleSignInButton returnTo={destination} />
          <div className="flex items-center gap-3 text-xs text-[#8E8E93]" aria-hidden="true"><span className="h-px flex-1 bg-white/10" />hoặc tiếp tục bằng mật khẩu<span className="h-px flex-1 bg-white/10" /></div>
        </>}
        <div>
          <div className={`${motion.field} ${emailError ? motion.invalid : ''}`}><input
            id="login-email"
            name="email"
            type="text"
            inputMode="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => { setEmail(event.target.value); setError(''); }}
            onBlur={() => setEmailTouched(true)}
            placeholder=" "
            aria-invalid={Boolean(emailError)}
            aria-describedby={`login-email-help${emailError ? ' login-email-error' : ''}`}
            className="field text-base"
          /><label htmlFor="login-email" className={motion.floatingLabel}>Email hoặc số điện thoại</label></div>
          <p id="login-email-help" className="mt-1.5 text-xs text-[#8E8E93]">Dùng email cũ hoặc số điện thoại đã đăng ký.</p>
          {emailError && <p id="login-email-error" className="mt-1 text-sm text-rose-300">{emailError}</p>}
        </div>

        <div>
          <div className={`${motion.field} ${passwordError || error ? motion.invalid : ''}`}>
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              onBlur={() => setPasswordTouched(true)}
              placeholder=" "
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'login-password-error' : undefined}
              className="field pr-12 text-base"
            />
            <label htmlFor="login-password" className={motion.floatingLabel}>Mật khẩu</label>
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              aria-pressed={showPassword}
              className={motion.eyeButton}
            >
              <AuthEyeIcon visible={showPassword} />
            </button>
          </div>
          {passwordError && <p id="login-password-error" className="mt-1 text-sm text-rose-300">{passwordError}</p>}
        </div>

        {error && <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        {authUnavailable && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Worktree này chưa có cấu hình Supabase Auth. Đăng nhập bị tắt để tránh dùng nhầm tài khoản JSON/mock. Thêm Project URL và Publishable Key vào `.env.local`, rồi khởi động lại dev server.</p>}
        {isDevelopmentMockAuthEnabled && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Đang ở chế độ demo local: đăng nhập không xác thực với Supabase.</p>}
        {authError && <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{authError === 'expired-link' ? 'Liên kết xác nhận đã hết hạn hoặc đã được sử dụng. Hãy đăng ký lại hoặc gửi yêu cầu mới.' : authError === 'verification-failed' ? 'Máy chủ chưa xác minh được liên kết. Hãy kiểm tra cấu hình Supabase hoặc thử gửi lại email.' : 'Liên kết xác nhận không hợp lệ hoặc thiếu mã xác minh.'}</p>}
        {confirmed && !authError && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">Email đã được xác nhận. Bạn có thể đăng nhập bằng email và mật khẩu vừa đăng ký.</p>}

        <button type="submit" disabled={!canSubmit || loginSuccess} aria-label={loginSuccess ? 'Đăng nhập thành công' : undefined} className={`primary min-h-12 w-full rounded-xl font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1] ${motion.submit} ${loading ? motion.submitBusy : ''} ${loginSuccess ? motion.submitSuccess : ''}`}>
          <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span><svg className={motion.successIcon} viewBox="0 0 22 22" aria-hidden="true"><path d="m5.5 11.5 4 4L17 7.5" /></svg>
        </button>


        <div className="flex flex-wrap justify-between gap-3 text-sm text-[#B0B0B8]">
          <span>Chưa có tài khoản? <Link href={registerHref} className="text-white underline underline-offset-4">Đăng ký</Link></span>
          <Link href="/forgot-password" className="text-white underline underline-offset-4">Quên mật khẩu?</Link>
        </div>
      </form>
    </AuthPageShell>
  );
}
