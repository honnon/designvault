import { NextRequest, NextResponse } from 'next/server';
import { setSession } from '@/server/auth';
import { clearGoogleOAuthCookies, googleLoginError, googleOAuthCookies, safeGoogleReturnTo } from '@/server/googleOAuth';
import { createSupabaseAuthClient } from '@/server/supabase-auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { store } from '@/server/store';

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return googleLoginError(request.url, 'supabase_not_configured');

  const query = request.nextUrl.searchParams;
  const code = query.get('code');
  if (query.get('error')) return googleLoginError(request.url, 'google_login_failed');
  if (!code) return googleLoginError(request.url, 'google_login_failed');

  const supabase = await createSupabaseAuthClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    console.error('Supabase Google sign-in code exchange failed:', exchangeError.message);
    return googleLoginError(request.url, 'google_login_failed');
  }

  const { data: { user: supabaseUser }, error: userError } = await supabase.auth.getUser();
  if (userError || !supabaseUser || !supabaseUser.email || !supabaseUser.email_confirmed_at) {
    console.error('Supabase Google sign-in did not return a verified user:', userError?.message ?? 'Missing verified email.');
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error('Could not clear the rejected Supabase session:', signOutError.message);
    return googleLoginError(request.url, 'google_email_unverified');
  }

  const email = supabaseUser.email.trim().toLowerCase();
  const existingUser = store.getUserByEmail(email);
  if (existingUser?.role === 'admin') {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error('Could not clear the rejected Supabase session:', signOutError.message);
    return googleLoginError(request.url, 'google_admin_not_allowed');
  }
  if (existingUser?.isLocked) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error('Could not clear the rejected Supabase session:', signOutError.message);
    return googleLoginError(request.url, 'google_account_locked');
  }

  const metadata = supabaseUser.user_metadata;
  const name = typeof metadata.full_name === 'string' ? metadata.full_name
    : typeof metadata.name === 'string' ? metadata.name : email.split('@')[0];
  const avatar = typeof metadata.avatar_url === 'string' ? metadata.avatar_url
    : typeof metadata.picture === 'string' ? metadata.picture : undefined;

  const user = existingUser ?? store.createUser({
    name: name.trim() || email.split('@')[0],
    email,
    role: 'member',
    avatar,
    downloadQuota: 10,
    downloadsUsed: 0,
  });
  await setSession(user.id);

  const destination = safeGoogleReturnTo(request.cookies.get(googleOAuthCookies.returnTo)?.value);
  const response = NextResponse.redirect(new URL(destination, request.url));
  clearGoogleOAuthCookies(response);
  return response;
}
