import { NextResponse } from 'next/server';
import { createPasswordResetToken } from '@/server/auth';
import { store } from '@/server/store';
export async function POST(request: Request) { const body = await request.json(); const user = store.getUserByEmail(String(body?.email ?? '')); if (user) createPasswordResetToken(user.id); return NextResponse.json({ message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được tạo. Email delivery NOT IMPLEMENTED.' }); }
