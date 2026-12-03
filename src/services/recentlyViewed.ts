const key = 'designvault:recently-viewed';
const MAX_RECENTLY_VIEWED = 8;

export function rememberProduct(productId: string): void {
  if (typeof window === 'undefined' || !productId) return;
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const current = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    const deduped = [productId, ...current.filter((id) => id !== productId)].slice(0, MAX_RECENTLY_VIEWED);
    window.localStorage.setItem(key, JSON.stringify(deduped));
  } catch {
    // Non-blocking localStorage access failure
  }
}

export function getRecentlyViewed(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_RECENTLY_VIEWED);
  } catch {
    return [];
  }
}

export function pruneRecentlyViewed(productId: string): void {
  if (typeof window === 'undefined' || !productId) return;
  try {
    const current = getRecentlyViewed();
    const filtered = current.filter((id) => id !== productId);
    window.localStorage.setItem(key, JSON.stringify(filtered));
  } catch {
    // Non-blocking localStorage access failure
  }
}

export function cleanRecentlyViewed(validIds: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const validSet = new Set(validIds);
    const current = getRecentlyViewed();
    const filtered = current.filter((id) => validSet.has(id));
    window.localStorage.setItem(key, JSON.stringify(filtered));
  } catch {
    // Non-blocking localStorage access failure
  }
}

