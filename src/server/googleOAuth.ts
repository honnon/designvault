import { NextResponse } from 'next/server';

export const googleOAuthCookies = {
  returnTo: 'dv_google_return_to',
};

export function safeGoogleReturnTo(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return '/account';
  }
  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return '/account';
    const parsed = new URL(value, 'https://designvault.invalid');
    return parsed.origin === 'https://designvault.invalid' ? `${parsed.pathname}${parsed.search}${parsed.hash}` : '/account';
  } catch {
    return '/account';
  }
}

export function clearGoogleOAuthCookies(response: NextResponse) {
  for (const name of Object.values(googleOAuthCookies)) {
    response.cookies.set(name, '', { httpOnly: true, expires: new Date(0), path: '/' });
  }
}

export function googleLoginError(requestUrl: string, error: string) {
  const url = new URL('/login/user', requestUrl);
  url.searchParams.set('error', error);
  const response = NextResponse.redirect(url);
  clearGoogleOAuthCookies(response);
  return response;
}
