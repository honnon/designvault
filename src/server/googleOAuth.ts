import { NextResponse } from 'next/server';

export { safeGoogleReturnTo, safeGoogleReturnToForRole } from './googleOAuthReturnTo';

export const googleOAuthReturnToCookie = 'dv_google_return_to';

export function googleOAuthError(requestUrl: string, error: string) {
  const url = new URL('/login', requestUrl);
  url.searchParams.set('authError', error);
  const response = NextResponse.redirect(url);
  response.cookies.set(googleOAuthReturnToCookie, '', { httpOnly: true, expires: new Date(0), path: '/' });
  return response;
}
