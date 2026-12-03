import crypto from 'crypto';
import { cookies } from 'next/headers';
import { store } from './store';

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
