'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import { useAuth } from '@/context/AuthContext';
import { isDevelopmentMockAuthEnabled, safeReturnTo } from '@/services/developmentMockAuthAdapter';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}>
      <UnifiedLoginPage />
    </Suspense>
  );
}

function UnifiedLoginPage() {
  const { login, loginDemo } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const requestedReturnTo = params.get('returnTo');
  const destination = safeReturnTo(requestedReturnTo);
  const googleError = params.get('error');
  const registerHref = requestedReturnTo ? `/register?returnTo=${encodeURIComponent(destination)}` : '/register';
  const roleParam = params.get('role'); // e.g. ?role=admin
  const [selectedRole, setSelectedRole] = useState<'user' | 'admin'>(roleParam === 'admin' ? 'admin' : 'user');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const googleErrors: Record<string, string> = {
    supabase_not_configured: 'Đăng nhập Google chưa được cấu hình với Supabase.',
    google_provider_not_configured: 'Google chưa được bật trong Supabase Auth. Vui lòng liên hệ quản trị viên.',
    google_email_unverified: 'Google không xác minh được email của bạn. Vui lòng thử tài khoản khác.',
    google_account_locked: 'Tài khoản đã bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    google_admin_not_allowed: 'Tài khoản quản trị viên không thể đăng nhập bằng Google.',
    google_login_failed: 'Không thể hoàn tất đăng nhập bằng Google. Vui lòng thử lại.',
  };

  const emailError = emailTouched && !validEmail(email) ? (email.trim() ? 'Vui lòng nhập email hợp lệ.' : 'Vui lòng nhập email.') : '';
  const passwordError = passwordTouched && !password ? 'Vui lòng nhập mật khẩu.' : '';
  const canSubmit = validEmail(email) && password.length > 0 && !loading;

  async function finishLogin(demo = false) {
    setError('');
    setLoading(true);
    try {
      const result = demo ? await loginDemo() : await login(email.trim(), password, selectedRole);
      if (!result.ok) {
        setError(result.error ?? 'Email hoặc mật khẩu không đúng.');
        return;
      }
      if (selectedRole === 'admin' && result.user?.role !== 'admin') {
        setError('Tài khoản không có quyền truy cập khu vực quản trị.');
        return;
      }
      const targetDestination = selectedRole === 'admin' && destination === '/account' ? '/admin' : destination;
      router.replace(targetDestination);
    } catch {
      setError(isDevelopmentMockAuthEnabled
        ? 'Không thể hoàn tất đăng nhập DEVELOPMENT. Vui lòng kiểm tra lưu trữ trình duyệt và thử lại.'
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
    <AuthPageShell title="Đăng nhập">
      {/* 2 DISTINCT CARDS FOR ROLE SELECTION */}
      <div className="mb-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
          Chọn vai trò đăng nhập
        </p>
        <div className="grid grid-cols-2 gap-3">
          {/* Card 1: User */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setSelectedRole('user');
              setError('');
            }}
            className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all duration-200 ${
              selectedRole === 'user'
                ? 'border-[#6366F1] bg-[#161622] shadow-[0_0_20px_rgba(99,102,241,0.2)]'
                : 'border-[#232328] bg-[#121215] opacity-75 hover:border-[#393940] hover:opacity-100'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1]/20 text-xs text-[#A5B4FC]">
                👤
              </span>
              {selectedRole === 'user' && (
                <span className="rounded-full bg-[#6366F1] px-2 py-0.5 text-[10px] font-bold text-white">
                  Đã chọn
                </span>
              )}
            </div>
            <div className="mt-3">
              <p className="text-sm font-semibold text-white">Người dùng</p>
              <p className="mt-0.5 text-[11px] text-[#8E8E93]">Thành viên & Sáng tạo</p>
            </div>
          </button>

          {/* Card 2: Admin */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setSelectedRole('admin');
              setError('');
            }}
            className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all duration-200 ${
              selectedRole === 'admin'
                ? 'border-amber-400 bg-[#221c10] shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                : 'border-[#232328] bg-[#121215] opacity-75 hover:border-[#393940] hover:opacity-100'
            }`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/20 text-xs text-amber-300">
                🛡️
              </span>
              {selectedRole === 'admin' && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-black">
                  Đã chọn
                </span>
              )}
            </div>
            <div className="mt-3">
              <p className="text-sm font-semibold text-white">Quản trị viên</p>
              <p className="mt-0.5 text-[11px] text-[#8E8E93]">Admin & Quản trị CMS</p>
            </div>
          </button>
        </div>
      </div>

      {selectedRole === 'user' && googleError && googleErrors[googleError] && (
        <p role="alert" aria-live="assertive" className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {googleErrors[googleError]}
        </p>
      )}

      {selectedRole === 'user' && (
        <>
          <a
            href={`/api/auth/google?returnTo=${encodeURIComponent(destination)}`}
            className="mb-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#393940] bg-[#17171B] px-4 text-sm font-semibold text-white hover:bg-[#202025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1]"
          >
            <span aria-hidden="true" className="font-bold text-base">G</span>
            Đăng nhập bằng Google
          </a>
          <div className="mb-5 flex items-center gap-3 text-xs text-[#8E8E93]">
            <span className="h-px flex-1 bg-[#29292F]" />
            HOẶC ĐĂNG NHẬP BẰNG EMAIL
            <span className="h-px flex-1 bg-[#29292F]" />
          </div>
        </>
      )}

      {/* FORM FIELDS */}
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-medium">
            {selectedRole === 'admin' ? 'Email quản trị' : 'Email'}
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
            onBlur={() => setEmailTouched(true)}
            placeholder={selectedRole === 'admin' ? 'admin@designvault.dev' : 'Ví dụ: nguyenvana@gmail.com'}
            aria-invalid={Boolean(emailError)}
            aria-describedby={`login-email-help${emailError ? ' login-email-error' : ''}`}
            className={`field min-h-12 focus-visible:ring-2 ${
              selectedRole === 'admin'
                ? 'border-amber-500/30 focus-visible:ring-amber-400'
                : 'focus-visible:ring-[#6366F1]'
            } ${emailError ? 'border-rose-500' : ''}`}
          />
          <p id="login-email-help" className="mt-1.5 text-xs text-[#8E8E93]">
            {selectedRole === 'admin'
              ? 'Nhập email quản trị viên được phân quyền.'
              : 'Nhập email dùng để đăng nhập.'}
          </p>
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
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              onBlur={() => setPasswordTouched(true)}
              placeholder="Nhập mật khẩu"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'login-password-error' : undefined}
              className={`field min-h-12 focus-visible:ring-2 ${
                selectedRole === 'admin'
                  ? 'border-amber-500/30 focus-visible:ring-amber-400'
                  : 'focus-visible:ring-[#6366F1]'
              } ${passwordError ? 'border-rose-500' : ''}`}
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

        {error && (
          <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className={`min-h-12 w-full rounded-xl font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
            selectedRole === 'admin'
              ? 'bg-amber-400 text-black hover:bg-amber-300 focus-visible:outline-amber-400'
              : 'primary focus-visible:outline-[#6366F1]'
          }`}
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

        {isDevelopmentMockAuthEnabled && selectedRole === 'user' && (
          <div className="border-t border-[#232328] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">DEVELOPMENT · TÀI KHOẢN THỬ NGHIỆM</p>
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
