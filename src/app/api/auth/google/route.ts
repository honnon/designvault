import { NextRequest, NextResponse } from 'next/server';
import { googleOAuthError, googleOAuthReturnToCookie, safeGoogleReturnTo } from '@/server/googleOAuth';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { isSupabaseConfigured } from '@/server/supabase-rest';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return googleOAuthError(request.url, 'google_supabase_not_configured');

  try {
    const supabase = await createSupabaseServerClient();
    const callbackUrl = new URL('/api/auth/google/callback', request.url);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl.toString(),
        scopes: 'openid email profile',
        queryParams: { prompt: 'select_account' },
      },
    });

    if (error || !data.url) {
      console.error('Could not start Supabase Google OAuth:', error?.message ?? 'Missing authorization URL.');
      return googleOAuthError(request.url, 'google_provider_not_configured');
    }

    const response = NextResponse.redirect(data.url);
    response.cookies.set(
      googleOAuthReturnToCookie,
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
  } catch (error) {
    console.error('Could not initialize Supabase Google OAuth:', error instanceof Error ? error.message : 'Unknown error.');
    return googleOAuthError(request.url, 'google_login_failed');
  }
}
