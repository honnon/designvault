import { NextResponse } from 'next/server';
import { hashPassword, setSession } from '@/server/auth';
import { store } from '@/server/store';
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const user = body?.email ? store.getUserByEmail(String(body.email)) : undefined;
  if (!user || !body?.password || !user.password || hashPassword(body.password) !== user.password) {
    return NextResponse.json({ error: 'Email hoặc mật khẩu không đúng.' }, { status: 401 });
  }
  if (user.isLocked) {
    return NextResponse.json({
      error: `Tài khoản đã bị tạm khóa.${user.lockReason ? ` Lý do: ${user.lockReason}` : ''}`,
      locked: true,
      lockReason: user.lockReason,
    }, { status: 403 });
  }
  if (body?.targetRole === 'admin' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Tài khoản không có quyền truy cập khu vực quản trị.' }, { status: 403 });
  }
  await setSession(user.id);
  return NextResponse.json({ user: store.publicUser(user) });
}
