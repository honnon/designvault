import { NextRequest, NextResponse } from 'next/server';
import { googleOAuthCookies, googleLoginError, safeGoogleReturnTo } from '@/server/googleOAuth';
import { createSupabaseAuthClient } from '@/server/supabase-auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return googleLoginError(request.url, 'supabase_not_configured');

  const supabase = await createSupabaseAuthClient();
  const callbackUrl = new URL('/api/auth/google/callback', request.url);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: callbackUrl.toString(),
      scopes: 'openid email profile',
    },
  });

  if (error || !data.url) {
    console.error('Supabase Google sign-in could not be started:', error?.message ?? 'Missing authorization URL.');
    return googleLoginError(request.url, 'google_provider_not_configured');
  }

  const response = NextResponse.redirect(data.url);
  response.cookies.set(
    googleOAuthCookies.returnTo,
    safeGoogleReturnTo(request.nextUrl.searchParams.get('returnTo')),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 600,
      path: '/',
    },
  );
  return response;
}
