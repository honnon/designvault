import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';

async function admin() { const user = await currentUser(); return user?.role === 'admin' ? user : undefined; }
export async function GET() { return await admin() ? NextResponse.json({ users: store.getUsers() }) : NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
export async function PATCH(request: Request) {
  if (!await admin()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json();
  const userId = String(body?.userId);

  if (body?.action === 'lock') {
    const reason = typeof body?.reason === 'string' && body.reason.trim() ? body.reason.trim() : 'Vi phạm điều khoản dịch vụ';
    const user = store.lockUser(userId, reason);
    return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  if (body?.action === 'unlock') {
    const user = store.unlockUser(userId);
    return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const allowed = ['visitor', 'member', 'seller', 'user', 'admin'] as const;
  if (!allowed.includes(body?.role)) return NextResponse.json({ error: 'Invalid role' }, { status: 422 });
  const user = store.updateUserRole(userId, body.role);
  return user ? NextResponse.json({ user }) : NextResponse.json({ error: 'User not found' }, { status: 404 });
}
