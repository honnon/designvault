const returnToOrigin = 'https://designvault.invalid';

export function safeGoogleReturnTo(value: string | null | undefined) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) {
    return '/explore';
  }

  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return '/explore';
    const parsed = new URL(value, returnToOrigin);
    return parsed.origin === returnToOrigin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : '/explore';
  } catch {
    return '/explore';
  }
}

function getNormalizedPathname(destination: string) {
  let pathname = new URL(destination, returnToOrigin).pathname;
  try {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const decoded = decodeURIComponent(pathname);
      if (decoded === pathname) break;
      pathname = decoded;
    }
    return new URL(pathname, returnToOrigin).pathname.toLowerCase();
  } catch {
    return null;
  }
}

export function safeGoogleReturnToForRole(value: string | null | undefined, role: string) {
  const destination = safeGoogleReturnTo(value);
  const pathname = getNormalizedPathname(destination);
  const fallback = role === 'seller' ? '/seller' : '/account';
  if (!pathname) return fallback;

  const isWithin = (path: string, root: string) => path === root || path.startsWith(`${root}/`);
  if (!['admin', 'seller', 'member'].includes(role)) return '/account';
  if (role !== 'admin' && isWithin(pathname, '/admin')) return fallback;
  if (role === 'member' && isWithin(pathname, '/seller')) return '/account';
  return destination;
}
