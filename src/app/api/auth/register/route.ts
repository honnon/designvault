import { NextResponse } from 'next/server';
import { hashPassword, setSession } from '@/server/auth';
import { store } from '@/server/store';
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = body?.name?.trim();
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password;

  if (body?.role === 'admin') {
    return NextResponse.json({ error: 'Không thể đăng ký tài khoản Quản trị viên công khai.' }, { status: 403 });
  }

  if (!name || !email || !email.includes('@') || typeof password !== 'string' || password.length < 6) {
    return NextResponse.json({ error: 'Thông tin đăng ký không hợp lệ.' }, { status: 422 });
  }
  if (store.getUserByEmail(email)) {
    return NextResponse.json({ error: 'Email đã được đăng ký.' }, { status: 409 });
  }
  const user = store.createUser({ name, email, role: 'member', password: hashPassword(password), downloadQuota: 10, downloadsUsed: 0 });
  await setSession(user.id);
  return NextResponse.json({ user }, { status: 201 });
}
