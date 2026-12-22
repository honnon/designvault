import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { getSupabaseAuthCooldownSeconds } from '@/server/auth-errors';
import { normalizeVietnamesePhone } from '@/server/phone-auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { createSupabaseSignupClient } from '@/server/supabase-signup';

export async function POST(request: Request) {
  const parsed: unknown = await request.json().catch(() => null);
  const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  const phone = normalizeVietnamesePhone(typeof body?.phone === 'string' ? body.phone : '');
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!phone || password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
    return NextResponse.json({ error: 'Số điện thoại hoặc mật khẩu không hợp lệ. Mật khẩu cần ít nhất 8 ký tự, gồm chữ và số.' }, { status: 422 });
  }

  let supabaseConfigured: boolean;
  try {
    supabaseConfigured = isSupabaseConfigured();
  } catch {
    return NextResponse.json({ error: 'Cấu hình Supabase Auth chưa đầy đủ.' }, { status: 503 });
  }
  if (!supabaseConfigured) {
    return NextResponse.json({ error: 'Đăng ký chưa khả dụng trong môi trường này.' }, { status: 503 });
  }

  try {
    const signupClient = createSupabaseSignupClient();
    const { data, error } = await signupClient.auth.signUp({ phone, password, options: { data: { name: phone } } });
    if (error) {
      const cooldownSeconds = getSupabaseAuthCooldownSeconds(error);
      const disabled = error.code === 'phone_provider_disabled';
      return NextResponse.json({
        error: disabled ? 'Đăng ký bằng số điện thoại chưa được bật trong cấu hình Supabase Auth.'
          : error.code === 'user_already_exists' ? 'Số điện thoại này đã có tài khoản.'
          : cooldownSeconds ? 'Bạn thử quá nhiều lần. Hãy chờ một chút rồi thử lại.'
          : 'Không thể tạo tài khoản bằng số điện thoại. Vui lòng kiểm tra số và thử lại.',
        ...(cooldownSeconds ? { cooldownSeconds } : {}),
      }, { status: disabled ? 503 : cooldownSeconds ? 429 : error.code === 'user_already_exists' ? 409 : 422 });
    }
    if (!data.session) {
      return NextResponse.json({ error: 'Dự án hiện yêu cầu xác nhận số điện thoại. Cần tắt bước này trong cấu hình Phone Auth trước khi đăng ký không dùng SMS.' }, { status: 503 });
    }

    const sessionClient = await createSupabaseServerClient();
    const { error: sessionError } = await sessionClient.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    if (sessionError) return NextResponse.json({ error: 'Tài khoản đã được tạo nhưng chưa lưu được phiên. Hãy thử đăng nhập.' }, { status: 503 });

    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Tài khoản đã được tạo nhưng hồ sơ chưa sẵn sàng. Hãy thử đăng nhập.' }, { status: 503 });
    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể kết nối hệ thống đăng ký. Vui lòng thử lại.' }, { status: 503 });
  }
}
