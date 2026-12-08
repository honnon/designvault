export function safeAuthReturnTo(value: unknown, fallback = '/explore'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }
  return value;
}

export function getSignupNextPath(returnTo: unknown): string {
  const login = new URL('/login', 'https://designvault.invalid');
  login.searchParams.set('confirmed', '1');
  login.searchParams.set('returnTo', safeAuthReturnTo(returnTo));
  return `${login.pathname}${login.search}`;
}

export function getAuthRedirectUrl(request: Request, nextPath: string, callbackPath = '/api/auth/confirm'): string {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  let origin: string;

  if (configuredSiteUrl) {
    let siteUrl: URL;
    try {
      siteUrl = new URL(configuredSiteUrl);
    } catch {
      throw new Error('NEXT_PUBLIC_SITE_URL must be a valid absolute URL.');
    }
    if (siteUrl.protocol !== 'https:' && siteUrl.protocol !== 'http:') {
      throw new Error('NEXT_PUBLIC_SITE_URL must use HTTP or HTTPS.');
    }
    if (siteUrl.username || siteUrl.password) throw new Error('NEXT_PUBLIC_SITE_URL must not contain credentials.');
    if (process.env.NODE_ENV === 'production' && siteUrl.protocol !== 'https:') {
      throw new Error('NEXT_PUBLIC_SITE_URL must use HTTPS in production.');
    }
    origin = siteUrl.origin;
  } else {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('NEXT_PUBLIC_SITE_URL is required for Supabase Auth redirects in production.');
    }
    origin = new URL(request.url).origin;
  }

  const callback = new URL(callbackPath, origin);
  callback.searchParams.set('next', safeAuthReturnTo(nextPath, '/login'));
  return callback.toString();
}
