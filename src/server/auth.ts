import crypto from 'crypto';
import { cookies } from 'next/headers';
import { store } from './store';
import { isSupabaseConfigured } from './supabase-rest';
import { createSupabaseServerClient } from './supabase-server';
import { firstRelated } from './quota';

const cookieName = 'dv_session';

export function hashPassword(password: string) {
  const salt = process.env.DESIGNVAULT_PASSWORD_SALT;
  if (!salt) throw new Error('DESIGNVAULT_PASSWORD_SALT is required.');
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function currentUser() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
    if (authError || !authUser) return undefined;

    const { data: profile, error: profileError } = await supabase.from('profiles')
      .select('id,email,name,role,avatar_url,is_locked,lock_reason,locked_at,created_at,download_quotas(download_limit,downloads_used)')
      .eq('id', authUser.id).maybeSingle();
    if (profileError || !profile || profile.is_locked) {
      if (profile?.is_locked) await supabase.auth.signOut();
      return undefined;
    }

    return {
      id: authUser.id,
      email: profile.email ?? authUser.email ?? '',
      phone: authUser.phone ?? undefined,
      name: profile.name ?? '',
      role: profile.role,
      avatar: profile.avatar_url ?? undefined,
      isLocked: profile.is_locked,
      lockReason: profile.lock_reason ?? undefined,
      lockedAt: profile.locked_at ?? undefined,
      downloadQuota: firstRelated(profile.download_quotas)?.download_limit ?? 10,
      downloadsUsed: firstRelated(profile.download_quotas)?.downloads_used ?? 0,
      createdAt: profile.created_at ?? authUser.created_at,
    } as Awaited<ReturnType<typeof store.publicUser>>;
  }

  const token = (await cookies()).get(cookieName)?.value;
  const session = token ? store.getSession(token) : undefined;
  const user = session ? store.getUser(session.userId) : undefined;
  if (!user || user.isLocked) {
    if (token && user?.isLocked) {
      store.deleteSession(token);
    }
    return undefined;
  }
  return store.publicUser(user);
}

export async function setSession(userId: string) {
  const session = store.createSession(userId);
  (await cookies()).set(cookieName, session.id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30, path: '/' });
}

export async function clearSession() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error('Không thể kết thúc phiên Supabase.');
    return;
  }
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) store.deleteSession(token);
  jar.set(cookieName, '', { httpOnly: true, expires: new Date(0), path: '/' });
}

export function createPasswordResetToken(userId: string) {
  return store.createPasswordResetToken(userId);
}

export function consumePasswordResetToken(rawToken: string) {
  return store.consumePasswordResetToken(rawToken);
}

export function updatePasswordForUser(userId: string, newPassword: string) {
  return store.setUserPassword(userId, hashPassword(newPassword));
}

export { cookieName };
