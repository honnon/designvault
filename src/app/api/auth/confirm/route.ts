import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { safeAuthReturnTo } from '@/server/auth-redirect';

const emailTypes: EmailOtpType[] = ['signup', 'email'];
const legacyTypes: EmailOtpType[] = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'];

function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;
  const next = safeAuthReturnTo(params.get('next'), '/login');

  // Older emails point here. Hosted Supabase may redirect with a URL fragment,
  // which the server cannot read. The browser carries it to the client page.
  if (!tokenHash && !params.has('error') && !params.has('error_code')) {
    const clientPage = new URL('/auth/confirm', request.url);
    clientPage.searchParams.set('next', next);
    const code = params.get('code');
    if (code) clientPage.searchParams.set('code', code);
    return noStore(NextResponse.redirect(clientPage));
  }

  const destination = new URL(next, request.url);
  if (!tokenHash || !type || !legacyTypes.includes(type)) {
    destination.searchParams.delete('confirmed');
    destination.searchParams.set('authError', params.has('error_code') ? 'expired-link' : 'invalid-link');
    return noStore(NextResponse.redirect(destination));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) {
      destination.searchParams.delete('confirmed');
      destination.searchParams.set('authError', 'expired-link');
    }
  } catch {
    destination.searchParams.delete('confirmed');
    destination.searchParams.set('authError', 'verification-failed');
  }
  return noStore(NextResponse.redirect(destination));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return noStore(NextResponse.json({ error: 'Liên kết xác nhận không hợp lệ.' }, { status: 400 }));
  }

  const tokenHash = typeof body.token_hash === 'string' ? body.token_hash : '';
  const type = typeof body.type === 'string' ? body.type as EmailOtpType : null;
  const code = typeof body.code === 'string' ? body.code : '';
  const accessToken = typeof body.access_token === 'string' ? body.access_token : '';
  const refreshToken = typeof body.refresh_token === 'string' ? body.refresh_token : '';
  const hasOtp = Boolean(tokenHash && type && emailTypes.includes(type));
  const hasCode = Boolean(code);
  const hasSession = Boolean(accessToken && refreshToken);

  if ([hasOtp, hasCode, hasSession].filter(Boolean).length !== 1
    || [tokenHash, code, accessToken, refreshToken].some((value) => value.length > 8192)) {
    return noStore(NextResponse.json({ error: 'Liên kết xác nhận thiếu mã hoặc không hợp lệ.' }, { status: 400 }));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const result = hasOtp
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type! })
      : hasCode
        ? await supabase.auth.exchangeCodeForSession(code)
        : await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });

    if (result.error || !result.data.user) {
      return noStore(NextResponse.json({ error: 'Liên kết xác nhận đã hết hạn hoặc không thể tạo phiên đăng nhập.' }, { status: 400 }));
    }
    return noStore(NextResponse.json({ confirmed: true }));
  } catch {
    return noStore(NextResponse.json({ error: 'Không thể kết nối Supabase để xác nhận email. Hãy thử lại sau.' }, { status: 503 }));
  }
}
