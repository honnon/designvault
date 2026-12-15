'use client';

import { FormEvent, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthPageShell from '@/components/AuthPageShell';
import AuthEyeIcon from '@/components/AuthEyeIcon';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import motion from '@/components/AuthFormMotion.module.css';
import { useAuth } from '@/context/AuthContext';
import { hasSupabaseAuthConfig, isDevelopmentMockAuthEnabled, isLocalJsonAuthEnabled, safeReturnTo } from '@/services/developmentMockAuthAdapter';
import { getPendingConfirmation, getPersistedAuthCooldownSeconds, persistAuthCooldownSeconds, savePendingConfirmation, clearPendingConfirmation } from '@/services/auth-browser-state';

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
type Field = 'name' | 'email' | 'password' | 'confirm';
type FormData = Record<Field, string>;

function validateField(field: Field, form: FormData): string {
  if (field === 'name') {
    const name = form.name.trim();
    if (!name) return 'Vui lòng nhập họ và tên.';
    if (!/\p{L}/u.test(name)) return 'Vui lòng nhập họ và tên hợp lệ.';
  }
  if (field === 'email') {
    if (!form.email.trim()) return 'Vui lòng nhập email.';
    if (!validEmail(form.email)) return 'Vui lòng nhập email hợp lệ.';
  }
  if (field === 'password') {
    if (!form.password) return 'Vui lòng nhập mật khẩu.';
    if (form.password.length < 8 || !/\p{L}/u.test(form.password) || !/\d/.test(form.password)) return 'Mật khẩu cần có ít nhất 8 ký tự, gồm chữ cái và chữ số.';
  }
  if (field === 'confirm') {
    if (!form.confirm) return 'Vui lòng xác nhận mật khẩu.';
    if (form.password !== form.confirm) return 'Mật khẩu xác nhận chưa khớp.';
  }
  return '';
}

export default function RegisterPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><RegisterForm /></Suspense>;
}

function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const requestedReturnTo = params.get('returnTo');
  const destination = safeReturnTo(requestedReturnTo);
  const loginHref = requestedReturnTo ? `/login?returnTo=${encodeURIComponent(destination)}` : '/login';
  const authUnavailable = !hasSupabaseAuthConfig && !isDevelopmentMockAuthEnabled && !isLocalJsonAuthEnabled;
  const [form, setForm] = useState<FormData>({ name: '', email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState<Record<Field, boolean>>({ name: false, email: false, password: false, confirm: false });
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [authStateRestored, setAuthStateRestored] = useState(false);
  const [loading, setLoading] = useState(false);

  const fieldError = (field: Field) => touched[field] || submitted || (field === 'confirm' && Boolean(form.confirm)) ? validateField(field, form) : '';
  const isValid = (['name', 'email', 'password', 'confirm'] as Field[]).every((field) => !validateField(field, form));
  const passwordStarted = Boolean(form.password) || touched.password;
  const passwordStrength = form.password ? Math.max(1,
    Number(form.password.length >= 8) + Number(/\p{L}/u.test(form.password)) + Number(/\d/.test(form.password)) + Number(form.password.length >= 12 || /[^\p{L}\d\s]/u.test(form.password)),
  ) : 0;
  const strengthColor = passwordStrength < 2 ? '#e4657b' : passwordStrength < 3 ? '#c98d4f' : '#54b996';

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCooldownSeconds(getPersistedAuthCooldownSeconds());
      const pending = getPendingConfirmation();
      if (pending) {
        setForm((current) => ({ ...current, email: pending.email }));
        setConfirmationEmail(pending.email);
        setNotice('Tài khoản này đang chờ xác nhận. Bạn có thể gửi lại liên kết xác nhận bên dưới.');
      }
      setAuthStateRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!authStateRestored) return;
    persistAuthCooldownSeconds(cooldownSeconds);
  }, [authStateRestored, cooldownSeconds]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => setCooldownSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const cooldownText = cooldownSeconds >= 60
    ? `${Math.floor(cooldownSeconds / 60)} phút ${cooldownSeconds % 60 ? `${cooldownSeconds % 60} giây` : ''}`.trim()
    : `${cooldownSeconds} giây`;

  function change(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
    setNotice('');
    if (field === 'email') {
      setConfirmationEmail('');
      clearPendingConfirmation();
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setTouched({ name: true, email: true, password: true, confirm: true });
    if (!authStateRestored || !isValid || cooldownSeconds > 0 || confirmationEmail || authUnavailable) return;
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const result = await register(form.name.trim(), form.email.trim(), form.password, destination);
      if (!result.ok) {
        setError(result.error ?? 'Không thể tạo tài khoản demo.');
        if (result.cooldownSeconds) setCooldownSeconds(result.cooldownSeconds);
        if (result.code === 'over_email_send_rate_limit') {
          setConfirmationEmail(form.email.trim());
          savePendingConfirmation(form.email, destination);
          setNotice('Supabase chưa gửi được email vì đang giới hạn gửi. Hãy dùng nút gửi lại sau thời gian chờ ngắn bên dưới.');
        }
        return;
      }
      if (result.needsEmailConfirmation) {
        setConfirmationEmail(form.email.trim());
        savePendingConfirmation(form.email, destination);
        setCooldownSeconds(60);
        setNotice(result.message ?? 'Đã gửi email xác nhận. Mở liên kết trong email khi máy chủ phát triển vẫn đang chạy tại đúng địa chỉ.');
        return;
      }
      router.replace(destination);
    } catch {
      setError(isDevelopmentMockAuthEnabled
        ? 'Không thể tạo tài khoản trong môi trường phát triển. Vui lòng kiểm tra bộ nhớ trình duyệt và thử lại.'
        : 'Không thể kết nối để tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    setError('');
    setNotice('');
    setResending(true);
    let retryAfterSeconds = 0;
    try {
      const response = await fetch('/api/auth/resend-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: confirmationEmail, returnTo: destination }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        retryAfterSeconds = typeof data.cooldownSeconds === 'number' ? data.cooldownSeconds : 0;
        throw new Error(data.error ?? 'Không thể gửi lại email xác nhận.');
      }
      setCooldownSeconds(60);
      setNotice(data.message ?? 'Đã yêu cầu gửi email xác nhận mới.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể gửi lại email xác nhận.');
      if (retryAfterSeconds > 0) setCooldownSeconds(retryAfterSeconds);
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthPageShell title="Tạo tài khoản">
      <form onSubmit={submit} noValidate className={motion.form}>
        {hasSupabaseAuthConfig && <>
          <GoogleSignInButton returnTo={destination} label="Đăng ký bằng Google" />
          <p className="-mt-2 text-center text-xs leading-5 text-[#8E8E93]">Tài khoản Google mới sẽ được tạo với quyền thành viên.</p>
          <div className="flex items-center gap-3 text-xs text-[#8E8E93]" aria-hidden="true"><span className="h-px flex-1 bg-white/10" />hoặc đăng ký bằng email<span className="h-px flex-1 bg-white/10" /></div>
        </>}
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium">Họ và tên</label>
          <input id="register-name" name="name" type="text" autoComplete="name" required maxLength={100} value={form.name} onChange={(event) => change('name', event.target.value)} onBlur={() => setTouched((current) => ({ ...current, name: true }))} placeholder="Tên hiển thị" aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name') ? 'register-name-error' : undefined} className={`field min-h-12 text-base focus-visible:ring-2 focus-visible:ring-[#6366F1] ${fieldError('name') ? 'border-rose-500' : ''}`} />
          {fieldError('name') && <p id="register-name-error" className="mt-1 text-sm text-rose-300">{fieldError('name')}</p>}
        </div>
        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium">Email</label>
          <input id="register-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={form.email} onChange={(event) => change('email', event.target.value)} onBlur={() => setTouched((current) => ({ ...current, email: true }))} placeholder="ten@email.com" aria-invalid={Boolean(fieldError('email'))} aria-describedby={fieldError('email') ? 'register-email-error' : undefined} className={`field min-h-12 text-base focus-visible:ring-2 focus-visible:ring-[#6366F1] ${fieldError('email') ? 'border-rose-500' : ''}`} />
          {fieldError('email') && <p id="register-email-error" className="mt-1 text-sm text-rose-300">{fieldError('email')}</p>}
        </div>
        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium">Mật khẩu</label>
          <div className={motion.field}>
            <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={form.password} onChange={(event) => change('password', event.target.value)} onBlur={() => setTouched((current) => ({ ...current, password: true }))} placeholder="Tạo mật khẩu" aria-invalid={Boolean(fieldError('password'))} aria-describedby={`register-password-help${fieldError('password') ? ' register-password-error' : ''}${passwordStarted ? ' register-password-rules' : ''}`} className={`field min-h-12 pr-12 text-base focus-visible:ring-2 focus-visible:ring-[#6366F1] ${fieldError('password') ? 'border-rose-500' : ''}`} />
            <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword} className={motion.eyeButton}><AuthEyeIcon visible={showPassword} /></button>
          </div>
          <p id="register-password-help" className="mt-1 text-xs leading-5 text-[#A0A0A8]">Ít nhất 8 ký tự.</p>
          {passwordStarted && <div style={{ '--strength-color': strengthColor } as CSSProperties}>
            <div className={motion.strength}><div className={motion.strengthBars} role="meter" aria-label="Độ mạnh mật khẩu" aria-valuemin={0} aria-valuemax={4} aria-valuenow={passwordStrength}>{[0,1,2,3].map((index) => <i key={index} data-active={index < passwordStrength} />)}</div><em className={motion.strengthLabel}>{['', 'Yếu', 'Trung bình', 'Khá', 'Mạnh'][passwordStrength]}</em></div>
            <ul id="register-password-rules" aria-label="Yêu cầu mật khẩu" className={motion.rules} aria-live="polite">
              <li aria-label={`${form.password.length >= 8 ? 'Đạt' : 'Chưa đạt'}: Ít nhất 8 ký tự`} className={motion.rule} data-met={form.password.length >= 8}>Ít nhất 8 ký tự</li>
              <li aria-label={`${/\p{L}/u.test(form.password) ? 'Đạt' : 'Chưa đạt'}: Có chữ cái`} className={motion.rule} data-met={/\p{L}/u.test(form.password)}>Có chữ cái</li>
              <li aria-label={`${/\d/.test(form.password) ? 'Đạt' : 'Chưa đạt'}: Có số`} className={motion.rule} data-met={/\d/.test(form.password)}>Có số</li>
            </ul>
          </div>}
          {fieldError('password') && <p id="register-password-error" className="mt-1 text-sm text-rose-300">{fieldError('password')}</p>}
        </div>
        <div>
          <label htmlFor="register-confirm" className="mb-1.5 block text-sm font-medium">Xác nhận mật khẩu</label>
          <div className={motion.field}>
            <input id="register-confirm" name="confirm" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" required value={form.confirm} onChange={(event) => change('confirm', event.target.value)} onBlur={() => setTouched((current) => ({ ...current, confirm: true }))} placeholder="Nhập lại mật khẩu" aria-invalid={Boolean(fieldError('confirm'))} aria-describedby={`${fieldError('confirm') ? 'register-confirm-error' : ''}${form.confirm && !fieldError('confirm') ? ' register-confirm-match' : ''}`.trim() || undefined} className={`field min-h-12 pr-12 text-base focus-visible:ring-2 focus-visible:ring-[#6366F1] ${fieldError('confirm') ? 'border-rose-500' : ''}`} />
            <button type="button" onClick={() => setShowConfirm((shown) => !shown)} aria-label={showConfirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'} aria-pressed={showConfirm} className={motion.eyeButton}><AuthEyeIcon visible={showConfirm} /></button>
          </div>
          {fieldError('confirm') && <p id="register-confirm-error" className="mt-1 text-sm text-rose-300">{fieldError('confirm')}</p>}
          {form.confirm && !fieldError('confirm') && <p id="register-confirm-match" role="status" className="mt-1 text-sm text-emerald-300">Mật khẩu đã khớp.</p>}
        </div>
        {notice && <p role="status" aria-live="polite" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{notice}</p>}
        {confirmationEmail && <p className="text-sm text-[#B0B0B8]">Địa chỉ cần kiểm tra: <strong className="break-all text-white">{confirmationEmail}</strong>. Nếu đây là email trường, hãy mở hộp thư của trường và mục Spam. Nếu tài khoản đã xác nhận, hãy dùng liên kết Đăng nhập bên dưới.</p>}
        {authUnavailable && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Worktree này chưa có cấu hình Supabase Auth. Không thể đăng ký thật hoặc gửi email. Thêm Project URL và Publishable Key vào `.env.local`, rồi khởi động lại dev server.</p>}
        {isDevelopmentMockAuthEnabled && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">Đang ở chế độ demo local: tài khoản không được tạo trong Supabase và không có email xác nhận.</p>}
        {confirmationEmail && <button type="button" disabled={resending || loading || cooldownSeconds > 0} onClick={() => void resendConfirmation()} className="min-h-11 w-full rounded-xl border border-white/20 px-4 text-sm text-white disabled:opacity-50">{resending ? 'Đang gửi lại…' : cooldownSeconds > 0 ? `Gửi lại sau ${cooldownText}` : 'Gửi lại email xác nhận'}</button>}
        {error && <p role="alert" aria-live="assertive" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
        <button type="submit" disabled={!authStateRestored || authUnavailable || !isValid || loading || cooldownSeconds > 0 || Boolean(confirmationEmail)} className={`primary min-h-12 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6366F1] ${motion.submit} ${loading ? motion.submitBusy : ''}`}>{loading ? 'Đang tạo tài khoản...' : cooldownSeconds > 0 ? `Thử lại sau ${cooldownText}` : confirmationEmail ? 'Chờ xác nhận email' : 'Đăng ký'}</button>
        <p className="text-sm text-[#B0B0B8]">Đã có tài khoản? <Link href={loginHref} className="text-white underline underline-offset-4">Đăng nhập</Link></p>
      </form>
    </AuthPageShell>
  );
}

