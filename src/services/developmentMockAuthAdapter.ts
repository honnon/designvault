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

interface StoredUser {
  user: User;
  password: string;
}

interface MockAuthState {
  users: StoredUser[];
  sessionUserId: string | null;
}

export const DEVELOPMENT_MOCK_AUTH_KEY = 'designvault:development-mock-auth';
export const isLocalJsonAuthEnabled = process.env.NODE_ENV === 'development'
  && process.env.NEXT_PUBLIC_ENABLE_LOCAL_JSON_AUTH === 'true';
export const hasSupabaseAuthConfig = Boolean(
  !isLocalJsonAuthEnabled
  && process.env.NEXT_PUBLIC_SUPABASE_URL
  && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
const hasAnySupabaseAuthConfig = Boolean(
  !isLocalJsonAuthEnabled
  && (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
);
export const isDevelopmentMockAuthEnabled = process.env.NODE_ENV === 'development'
  && process.env.NEXT_PUBLIC_ENABLE_DEVELOPMENT_MOCK_AUTH === 'true'
  && !hasAnySupabaseAuthConfig;
export const DEMO_EMAIL = 'demo@designvault.dev';
export const DEMO_PASSWORD = 'DemoPass123!';
const returnToOrigin = 'https://designvault.invalid';

const emptyState = (): MockAuthState => ({ users: [], sessionUserId: null });

function validUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const user = value as Partial<User>;
  return typeof user.id === 'string' && typeof user.name === 'string'
    && typeof user.email === 'string' && user.authMode === 'development-mock';
}

function readState(): MockAuthState {
  const raw = window.localStorage.getItem(DEVELOPMENT_MOCK_AUTH_KEY);
  if (!raw) return emptyState();
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Dữ liệu đăng nhập demo không hợp lệ.');
  const state = parsed as Partial<MockAuthState>;
  if (!Array.isArray(state.users) || (state.sessionUserId !== null && typeof state.sessionUserId !== 'string')) {
    throw new Error('Dữ liệu đăng nhập demo không hợp lệ.');
  }
  const users = state.users as unknown[];
  if (!users.every((entry) => entry && typeof entry === 'object'
    && validUser((entry as Partial<StoredUser>).user)
    && typeof (entry as Partial<StoredUser>).password === 'string')) {
    throw new Error('Dữ liệu đăng nhập demo không hợp lệ.');
  }
  return { users: users as StoredUser[], sessionUserId: state.sessionUserId };
}

function writeState(state: MockAuthState): void {
  window.localStorage.setItem(DEVELOPMENT_MOCK_AUTH_KEY, JSON.stringify(state));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

function createUser(name: string, email: string): User {
  return {
    id: `mock-${crypto.randomUUID()}`,
    name: name.trim(),
    email: normalizeEmail(email),
    role: 'member',
    downloadQuota: 10,
    downloadsUsed: 0,
    createdAt: new Date().toISOString(),
    authMode: 'development-mock',
  };
}

function getOrCreateDemoUser(state: MockAuthState): StoredUser {
  const existing = state.users.find((entry) => entry.user.email === DEMO_EMAIL);
  if (existing) return existing;
  const entry = { user: createUser('Tài khoản Demo', DEMO_EMAIL), password: DEMO_PASSWORD };
  state.users.push(entry);
  return entry;
}


export const developmentMockAuthAdapter = {
  async restore(): Promise<User | null> {
    const state = readState();
    const current = state.users.find((entry) => entry.user.id === state.sessionUserId);
    return current ? current.user : null;
  },

  async login(email: string, password: string, targetRole?: 'admin' | 'user' | 'member'): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(email);
    if (!validEmail(normalizedEmail)) return { ok: false, error: 'Email hoặc mật khẩu không đúng.' };
    const state = readState();
    const entry = state.users.find((candidate) => candidate.user.email === normalizedEmail && candidate.password === password);
    if (!entry) return { ok: false, error: 'Email hoặc mật khẩu không đúng.' };
    if (entry.user.isLocked) {
      return { ok: false, error: `Tài khoản đã bị tạm khóa.${entry.user.lockReason ? ` Lý do: ${entry.user.lockReason}` : ''}` };
    }
    if (targetRole === 'admin' && entry.user.role !== 'admin') {
      return { ok: false, error: 'Tài khoản không có quyền truy cập khu vực quản trị.' };
    }
    state.sessionUserId = entry.user.id;
    writeState(state);
    return { ok: true, user: entry.user };
  },

  async register(name: string, email: string, password: string): Promise<AuthResult> {
    const normalizedName = name.trim();
    const normalizedEmail = normalizeEmail(email);
    if (!/\p{L}/u.test(normalizedName)) return { ok: false, error: 'Vui lòng nhập họ và tên hợp lệ.' };
    if (!validEmail(normalizedEmail)) return { ok: false, error: 'Vui lòng nhập email hợp lệ.' };
    if (password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
      return { ok: false, error: 'Mật khẩu cần có ít nhất 8 ký tự, gồm chữ cái và chữ số.' };
    }
    const state = readState();
    if (state.users.some((entry) => entry.user.email === normalizedEmail)) {
      return { ok: false, error: 'Email này đã được sử dụng.' };
    }
    const user = createUser(normalizedName, normalizedEmail);
    state.users.push({ user, password });
    state.sessionUserId = user.id;
    writeState(state);
    return { ok: true, user };
  },

  async loginDemo(): Promise<AuthResult> {
    const state = readState();
    const entry = getOrCreateDemoUser(state);
    state.sessionUserId = entry.user.id;
    writeState(state);
    return { ok: true, user: entry.user };
  },


  async logout(): Promise<void> {
    const state = readState();
    state.sessionUserId = null;
    writeState(state);
  },
};

export function isDevelopmentMockUser(user: User | null | undefined): boolean {
  return user?.authMode === 'development-mock';
}

export function safeReturnTo(value: string | null, fallback = '/account'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || /[\u0000-\u001f]/.test(value)) return fallback;
  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return fallback;
    const parsed = new URL(value, returnToOrigin);
    if (parsed.origin !== returnToOrigin) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
