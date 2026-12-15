import type { User } from '@/types';

export interface AuthResult {
  ok: boolean;
  user?: User;
  error?: string;
  message?: string;
  needsEmailConfirmation?: boolean;
  cooldownSeconds?: number;
  code?: string;
}

async function readAuthResponse(response: Response): Promise<AuthResult> {
  const data = await response.json().catch(() => ({}));
  if (response.status === 202 && data.needsEmailConfirmation === true) {
    return { ok: true, needsEmailConfirmation: true, message: data.message };
  }
  if (!response.ok) {
    return {
      ok: false,
      error: typeof data.error === 'string' ? data.error : 'Không thể xác thực tài khoản.',
      cooldownSeconds: typeof data.cooldownSeconds === 'number' ? data.cooldownSeconds : undefined,
      code: typeof data.code === 'string' ? data.code : undefined,
    };
  }
  if (!isUser(data.user)) return { ok: false, error: 'Phản hồi tài khoản không hợp lệ.' };
  return { ok: true, user: data.user };
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const user = value as Record<string, unknown>;
  return typeof user.id === 'string'
    && typeof user.name === 'string'
    && typeof user.email === 'string'
    && typeof user.role === 'string'
    && ['visitor', 'member', 'seller', 'user', 'admin'].includes(user.role)
    && typeof user.downloadQuota === 'number'
    && typeof user.downloadsUsed === 'number'
    && typeof user.createdAt === 'string';
}

export const jsonMockAuthAdapter = {
  async restore(): Promise<User | null> {
    const response = await fetch('/api/auth/me', { credentials: 'include' });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error('Không thể khôi phục phiên đăng nhập.');
    const data = await response.json();
    if (!isUser(data.user)) throw new Error('Phản hồi tài khoản không hợp lệ.');
    return data.user;
  },

  async login(email: string, password: string, targetRole?: 'admin' | 'user' | 'member'): Promise<AuthResult> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password, targetRole }),
    });
    return readAuthResponse(response);
  },

  async register(name: string, email: string, password: string, returnTo = '/explore'): Promise<AuthResult> {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name, email, password, returnTo }),
    });
    return readAuthResponse(response);
  },

  async logout(): Promise<void> {
    const response = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    if (!response.ok) throw new Error('Không thể đăng xuất. Vui lòng thử lại.');
  },
};
