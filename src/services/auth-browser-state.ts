const authCooldownKey = 'designvault:auth-cooldown-until';
const pendingConfirmationKey = 'designvault:pending-confirmation';

export type PendingConfirmation = { email: string; returnTo: string };

function storage() {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function getPersistedAuthCooldownSeconds(): number {
  const store = storage();
  if (!store) return 0;
  try {
    const until = Number(store.getItem(authCooldownKey));
    if (!Number.isFinite(until) || until <= Date.now()) {
      store.removeItem(authCooldownKey);
      return 0;
    }
    return Math.ceil((until - Date.now()) / 1000);
  } catch {
    return 0;
  }
}

export function persistAuthCooldownSeconds(seconds: number): void {
  const store = storage();
  if (!store) return;
  try {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      store.removeItem(authCooldownKey);
      return;
    }
    store.setItem(authCooldownKey, String(Date.now() + Math.ceil(seconds) * 1000));
  } catch {
    // Auth should continue to work if browser storage is unavailable.
  }
}

export function getPendingConfirmation(): PendingConfirmation | null {
  const store = storage();
  if (!store) return null;
  try {
    const parsed: unknown = JSON.parse(store.getItem(pendingConfirmationKey) ?? 'null');
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as Partial<PendingConfirmation>;
    if (typeof value.email !== 'string' || typeof value.returnTo !== 'string') return null;
    return { email: value.email, returnTo: value.returnTo };
  } catch {
    try { store.removeItem(pendingConfirmationKey); } catch { /* Ignore storage restrictions. */ }
    return null;
  }
}

export function savePendingConfirmation(email: string, returnTo: string): void {
  try {
    storage()?.setItem(pendingConfirmationKey, JSON.stringify({ email: email.trim().toLowerCase(), returnTo }));
  } catch {
    // Resend remains available by entering the email again on the login page.
  }
}

export function clearPendingConfirmation(): void {
  try {
    storage()?.removeItem(pendingConfirmationKey);
  } catch {
    // Ignore storage restrictions; the email can be entered again manually.
  }
}

export function clearAuthBrowserState(): void {
  const store = storage();
  try {
    store?.removeItem(authCooldownKey);
    store?.removeItem(pendingConfirmationKey);
  } catch {
    // Auth should continue to work if browser storage is unavailable.
  }
}
