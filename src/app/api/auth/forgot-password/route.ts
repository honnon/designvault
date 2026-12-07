import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { getAuthRedirectUrl } from '@/server/auth-redirect';
import { getSupabaseAuthCooldownSeconds, getSupabaseAuthErrorMessage } from '@/server/auth-errors';
import { isSupabaseConfigured } from '@/server/supabase-rest';

type AuthErrorDetails = {
  code?: string;
  message?: string;
  name?: string;
  status?: number;
};

function getErrorDetails(error: unknown): AuthErrorDetails {
  if (error && typeof error === 'object') {
    const value = error as Record<string, unknown>;
    return {
      ...(typeof value.code === 'string' ? { code: value.code } : {}),
      ...(typeof value.message === 'string' ? { message: value.message } : {}),
      ...(typeof value.name === 'string' ? { name: value.name } : {}),
      ...(typeof value.status === 'number' ? { status: value.status } : {}),
    };
  }
  return error instanceof Error ? { name: error.name, message: error.message } : {};
}

function fail(
  message: string,
  status: number,
  requestId: string,
  details?: AuthErrorDetails,
) {
  const cooldownSeconds = details ? getSupabaseAuthCooldownSeconds(details) : undefined;
  const response = NextResponse.json({
    error: message,
    ...(details?.code ? { code: details.code } : {}),
    ...(cooldownSeconds ? { cooldownSeconds } : {}),
    requestId,
  }, { status });

  if (cooldownSeconds) response.headers.set('Retry-After', String(cooldownSeconds));
  return response;
}

function logFailure(requestId: string, details: AuthErrorDetails) {
  // Never log the submitted email, reset token, or raw provider message.
  console.error('[auth:forgot-password]', {
    requestId,
    name: details.name,
    code: details.code,
    status: details.status,
  });
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail('Vui lòng nhập địa chỉ email hợp lệ.', 422, requestId);
  }

  let configured: boolean;
  try {
    configured = isSupabaseConfigured();
  } catch (error) {
    const details = getErrorDetails(error);
    logFailure(requestId, details);
    return fail('Cấu hình Supabase chưa đầy đủ. Kiểm tra NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY rồi khởi động lại Next.js.', 503, requestId, details);
  }

  if (!configured) {
    return fail('Supabase Auth chưa được cấu hình. Chức năng gửi email đặt lại mật khẩu không hoạt động ở chế độ dữ liệu mẫu.', 503, requestId);
  }

  let redirectTo: string;
  try {
    redirectTo = getAuthRedirectUrl(request, '/reset-password');
  } catch (error) {
    const details = getErrorDetails(error);
    logFailure(requestId, details);
    return fail('URL callback đặt lại mật khẩu chưa hợp lệ. Kiểm tra NEXT_PUBLIC_SITE_URL và danh sách Redirect URLs trong Supabase Auth.', 503, requestId, details);
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      const details = getErrorDetails(error);
      const cooldownSeconds = getSupabaseAuthCooldownSeconds(details);
      const status = cooldownSeconds ? 429 : details.status && details.status >= 400 && details.status < 500 ? 422 : 503;
      logFailure(requestId, details);
      return fail(getSupabaseAuthErrorMessage(details), status, requestId, details);
    }
  } catch (error) {
    const details = getErrorDetails(error);
    logFailure(requestId, details);
    return fail(getSupabaseAuthErrorMessage(details), 503, requestId, details);
  }

  // Keep the response neutral so callers cannot discover whether an email is registered.
  return NextResponse.json({
    message: 'Nếu email tồn tại, Supabase sẽ gửi hướng dẫn đặt lại mật khẩu.',
    requestId,
  });
}
