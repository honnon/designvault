import { NextResponse } from 'next/server';

export const googleOAuthReturnToCookie = 'dv_google_return_to';

export function safeGoogleReturnTo(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return '/explore';
  }

  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return '/explore';
    const parsed = new URL(value, 'https://designvault.invalid');
    return parsed.origin === 'https://designvault.invalid' ? `${parsed.pathname}${parsed.search}${parsed.hash}` : '/explore';
  } catch {
    return '/explore';
  }
}

export function googleOAuthError(requestUrl: string, error: string) {
  const url = new URL('/login', requestUrl);
  url.searchParams.set('authError', error);
  const response = NextResponse.redirect(url);
  response.cookies.set(googleOAuthReturnToCookie, '', { httpOnly: true, expires: new Date(0), path: '/' });
  return response;
}
