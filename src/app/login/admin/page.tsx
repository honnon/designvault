'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import { useAuth } from '@/context/AuthContext';
import { safeReturnTo } from '@/services/developmentMockAuthAdapter';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const requestedReturnTo = params.get('returnTo');
  const destination = safeReturnTo(requestedReturnTo, '/admin');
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

  async function finishLogin() {
    setError('');
    setLoading(true);
    try {
      const result = await login(email.trim(), password, 'admin');
      if (!result.ok) {
        setError(result.error ?? 'Email hoặc mật khẩu không đúng hoặc tài khoản không có quyền quản trị.');
        return;
      }
      if (result.user?.role !== 'admin') {
        setError('Tài khoản không có quyền truy cập khu vực quản trị.');
        return;
      }
      router.replace(destination.startsWith('/admin') ? destination : '/admin');
    } catch {
      setError('Không thể kết nối đến máy chủ xác thực.');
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
    <AuthPageShell title="Xác thực Quản trị viên">
      <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-300">
        <span>Khu vực giới hạn: <strong>Chỉ dành cho quản trị viên</strong></span>
        <Link href="/login" className="text-white hover:underline">Đổi vai trò</Link>
      </div>
      <p className="mb-5 text-xs leading-5 text-[#A1A1AA]">
        Tài khoản Admin phải tồn tại trong Supabase Auth và có vai trò <code>admin</code> trong hồ sơ. Các biến <code>DESIGNVAULT_ADMIN_*</code> chỉ dùng cho JSON store cục bộ.
      </p>
      <p className="-mt-2 mb-5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs leading-5 text-[#A1A1AA]">
        Trên mỗi máy chạy local, cần tự cấu hình <code>.env.local</code> bằng cùng Supabase Project URL và Publishable Key (file này không đi theo Git). Mật khẩu phải là mật khẩu của Supabase Auth; nếu báo thiếu quyền, kiểm tra hồ sơ có role <code>admin</code>.
      </p>

      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="admin-login-email" className="mb-2 block text-sm font-medium">Email quản trị</label>
          <input
            id="admin-login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => { setEmail(event.target.value); setError(''); }}
            onBlur={() => setEmailTouched(true)}
            placeholder="admin@designvault.dev"
            aria-invalid={Boolean(emailError)}
            aria-describedby={`admin-login-email-help${emailError ? ' admin-login-email-error' : ''}`}
            className={`field min-h-12 border-amber-500/30 focus-visible:ring-2 focus-visible:ring-amber-400 ${emailError ? 'border-rose-500' : ''}`}
          />
          <p id="admin-login-email-help" className="mt-1.5 text-xs text-[#8E8E93]">Nhập email quản trị viên được cấp phép.</p>
          {emailError && <p id="admin-login-email-error" className="mt-1 text-sm text-rose-300">{emailError}</p>}
        </div>

        <div>
          <label htmlFor="admin-login-password" className="mb-2 block text-sm font-medium">Mật khẩu</label>
          <div className="flex gap-2">
            <input
              id="admin-login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => { setPassword(event.target.value); setError(''); }}
              onBlur={() => setPasswordTouched(true)}
              placeholder="Nhập mật khẩu quản trị"
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'admin-login-password-error' : undefined}
              className={`field min-h-12 border-amber-500/30 focus-visible:ring-2 focus-visible:ring-amber-400 ${passwordError ? 'border-rose-500' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="min-h-12 shrink-0 rounded-xl border border-[#393940] px-3 text-xs text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {showPassword ? 'Ẩn' : 'Hiện'}
            </button>
          </div>
          {passwordError && <p id="admin-login-password-error" className="mt-1 text-sm text-rose-300">{passwordError}</p>}
        </div>

        {error && (
          <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="min-h-12 w-full rounded-xl bg-amber-400 py-3 font-semibold text-black transition-colors hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:opacity-50"
        >
          {loading ? 'Đang xác thực...' : 'Đăng nhập Quản trị'}
        </button>


        <div className="flex justify-between gap-3 text-sm text-[#B0B0B8]">
          <Link href="/login" className="text-white hover:underline">
            ← Quay lại chọn vai trò
          </Link>
          <Link href="/login/user" className="text-white hover:underline">
            Đăng nhập người dùng
          </Link>
        </div>
      </form>
    </AuthPageShell>
  );
}
