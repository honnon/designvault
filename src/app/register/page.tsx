'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AuthPageShell from '@/components/AuthPageShell';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import { hasSupabaseAuthConfig, safeReturnTo } from '@/services/developmentMockAuthAdapter';

export default function RegisterPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><RegisterContent /></Suspense>;
}

function RegisterContent() {
  const params = useSearchParams();
  const destination = safeReturnTo(params.get('returnTo'));

  return (
    <AuthPageShell title="Tạo tài khoản">
      <div className="space-y-6">
        <p className="text-sm leading-7 text-[#B0B0B8]">Dùng tài khoản Google để tạo hồ sơ DesignVault và bắt đầu khám phá tài nguyên.</p>
        {hasSupabaseAuthConfig ? (
          <GoogleSignInButton returnTo={destination} label="Đăng ký bằng Google" />
        ) : (
          <p role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">Đăng ký bằng Google chưa khả dụng trong môi trường này.</p>
        )}
        <p className="text-xs leading-6 text-[#8E8E93]">Google xác minh tài khoản của bạn. Sau khi đồng ý, bạn sẽ quay lại DesignVault với quyền thành viên.</p>
        <p className="border-t border-white/10 pt-5 text-sm text-[#B0B0B8]">Đã có tài khoản? <Link href={`/login?returnTo=${encodeURIComponent(destination)}`} className="font-semibold text-white underline underline-offset-4">Đăng nhập</Link></p>
      </div>
    </AuthPageShell>
  );
}
