import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({
    error: 'Đăng ký bằng email và mật khẩu đã ngừng hỗ trợ. Vui lòng đăng ký bằng Google.',
    next: '/register',
  }, { status: 410 });
}
