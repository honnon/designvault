import { NextRequest, NextResponse } from 'next/server';
import { googleOAuthError, googleOAuthReturnToCookie, safeGoogleReturnToForRole } from '@/server/googleOAuth';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { isSupabaseConfigured } from '@/server/supabase-rest';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return googleOAuthError(request.url, 'google_supabase_not_configured');

  const code = request.nextUrl.searchParams.get('code');
  if (!code || request.nextUrl.searchParams.has('error')) return googleOAuthError(request.url, 'google_login_failed');

  try {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      console.error('Supabase Google OAuth code exchange failed:', exchangeError.message);
      return googleOAuthError(request.url, 'google_login_failed');
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user?.email || !user.email_confirmed_at) {
      await supabase.auth.signOut();
      return googleOAuthError(request.url, 'google_email_unverified');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role,is_locked')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error('Google OAuth profile lookup failed:', profileError?.message ?? 'Profile not found.');
      await supabase.auth.signOut();
      return googleOAuthError(request.url, 'google_profile_missing');
    }
    if (profile.is_locked) {
      await supabase.auth.signOut();
      return googleOAuthError(request.url, 'google_account_locked');
    }
    if (profile.role === 'admin') {
      await supabase.auth.signOut();
      return googleOAuthError(request.url, 'google_admin_not_allowed');
    }

    const destination = safeGoogleReturnToForRole(
      request.cookies.get(googleOAuthReturnToCookie)?.value,
      profile.role,
    );
    const response = NextResponse.redirect(new URL(destination, request.url));
    response.cookies.set(googleOAuthReturnToCookie, '', { httpOnly: true, expires: new Date(0), path: '/' });
    return response;
  } catch (error) {
    console.error('Supabase Google OAuth callback failed:', error instanceof Error ? error.message : 'Unknown error.');
    return googleOAuthError(request.url, 'google_login_failed');
  }
}
