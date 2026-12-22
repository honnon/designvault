import { NextResponse } from 'next/server';
import { hashPassword, setSession } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { currentUser } from '@/server/auth';
import { getSupabaseAuthCooldownSeconds, getSupabaseLoginErrorMessage } from '@/server/auth-errors';
import { normalizeVietnamesePhone } from '@/server/phone-auth';

async function signOutQuietly(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  try {
    await supabase.auth.signOut();
  } catch {
    // Do not turn a denied or incomplete login into an unhandled server error.
  }
}

export async function POST(request: Request) {
  const parsed = await request.json().catch(() => null);
  const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed as Record<string, unknown>
    : null;

  let supabaseConfigured: boolean;
  try {
    supabaseConfigured = isSupabaseConfigured();
  } catch {
    return NextResponse.json({ error: 'Cấu hình Supabase Auth chưa đầy đủ. Kiểm tra URL và Publishable Key.' }, { status: 503 });
  }
  const isolatedJsonAuth = process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true';
  if (!supabaseConfigured && !isolatedJsonAuth) {
    return NextResponse.json({ error: 'Supabase Auth chưa được cấu hình trong worktree này. Thêm Project URL và Publishable Key vào .env.local rồi khởi động lại.' }, { status: 503 });
  }

  if (!supabaseConfigured && isolatedJsonAuth) {
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const user = email ? store.getUserByEmail(email) : undefined;
    if (!user || !password || !user.password || hashPassword(password) !== user.password) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không đúng.' }, { status: 401 });
    }
    if (user.isLocked) {
      return NextResponse.json({ error: 'Tài khoản đã bị tạm khóa.', locked: true, lockReason: user.lockReason }, { status: 403 });
    }
    if (body?.targetRole === 'admin' && user.role !== 'admin') {
      return NextResponse.json({ error: 'Tài khoản không có quyền truy cập khu vực quản trị.' }, { status: 403 });
    }
    await setSession(user.id);
    return NextResponse.json({ user: store.publicUser(user) });
  }

  const identifier = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = normalizeVietnamesePhone(identifier);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!identifier || !password) return NextResponse.json({ error: 'Thông tin đăng nhập không đúng.' }, { status: 401 });

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: 'Không thể khởi tạo Supabase Auth. Kiểm tra cấu hình môi trường rồi thử lại.' }, { status: 503 });
  }
  let error;
  try {
    ({ error } = await supabase.auth.signInWithPassword(phone ? { phone, password } : { email: identifier, password }));
  } catch {
    return NextResponse.json({ error: 'Không thể kết nối Supabase Auth. Vui lòng thử lại sau.' }, { status: 503 });
  }
  if (error) {
    const cooldownSeconds = getSupabaseAuthCooldownSeconds(error);
    return NextResponse.json({
      error: getSupabaseLoginErrorMessage(error),
      ...(error.code ? { code: error.code } : {}),
      ...(cooldownSeconds ? { cooldownSeconds } : {}),
    }, { status: cooldownSeconds ? 429 : error.code === 'email_not_confirmed' ? 403 : 401 });
  }

  let user;
  try {
    user = await currentUser();
  } catch {
    user = undefined;
  }
  if (!user) {
    await signOutQuietly(supabase);
    return NextResponse.json({ error: 'Tài khoản bị khóa hoặc hồ sơ chưa sẵn sàng. Phiên đăng nhập đã được đóng.' }, { status: 403 });
  }
  if (body?.targetRole === 'admin' && user.role !== 'admin') {
    await signOutQuietly(supabase);
    return NextResponse.json({ error: 'Tài khoản không có quyền truy cập khu vực quản trị.' }, { status: 403 });
  }
  return NextResponse.json({ user });
}
