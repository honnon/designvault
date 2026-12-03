import { NextResponse } from 'next/server';
import { consumePasswordResetToken, updatePasswordForUser } from '@/server/auth';
export async function POST(request: Request) { const body = await request.json(); const token = consumePasswordResetToken(String(body?.token ?? '')); const password = String(body?.password ?? ''); if (!token || password.length < 8) return NextResponse.json({ error: 'Token không hợp lệ hoặc mật khẩu quá ngắn' }, { status: 422 }); updatePasswordForUser(token.userId, password); return NextResponse.json({ ok: true }); }
