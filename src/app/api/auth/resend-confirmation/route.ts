import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseSignupClient } from '@/server/supabase-signup';
import { getAuthRedirectUrl, getSignupNextPath, safeAuthReturnTo } from '@/server/auth-redirect';
import { getSupabaseAuthCooldownSeconds, getSupabaseAuthErrorMessage } from '@/server/auth-errors';

export async function POST(request: Request) {
  const parsed = await request.json().catch(() => null);
  const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed as Record<string, unknown>
    : null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Vui lòng nhập email hợp lệ.' }, { status: 422 });
  }

  let supabaseConfigured: boolean;
  try {
    supabaseConfigured = isSupabaseConfigured();
  } catch {
    return NextResponse.json({ error: 'Cấu hình Supabase Auth chưa đầy đủ. Kiểm tra URL và Publishable Key.' }, { status: 503 });
  }
  if (!supabaseConfigured) {
    return NextResponse.json({ error: 'Tính năng gửi lại email cần cấu hình Supabase Auth.' }, { status: 501 });
  }

  let emailRedirectTo: string;
  try {
    emailRedirectTo = getAuthRedirectUrl(request, getSignupNextPath(safeAuthReturnTo(body?.returnTo)), '/auth/confirm');
  } catch {
    return NextResponse.json({ error: 'Địa chỉ callback email chưa được cấu hình cho môi trường này.' }, { status: 503 });
  }

  try {
    const supabase = createSupabaseSignupClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo },
    });
    if (error) {
      const cooldownSeconds = getSupabaseAuthCooldownSeconds(error);
      return NextResponse.json({
        error: getSupabaseAuthErrorMessage(error),
        ...(error.code ? { code: error.code } : {}),
        ...(cooldownSeconds ? { cooldownSeconds } : {}),
      }, {
        status: cooldownSeconds ? 429 : 503,
      });
    }
  } catch {
    return NextResponse.json({ error: 'Không thể kết nối Supabase Auth. Vui lòng thử lại sau.' }, { status: 503 });
  }

  return NextResponse.json({ message: 'Nếu tài khoản chưa xác nhận, email mới sẽ được gửi đến đúng địa chỉ đã nhập. Nếu đã xác nhận, sẽ không có email mới; hãy đăng nhập.' });
}
