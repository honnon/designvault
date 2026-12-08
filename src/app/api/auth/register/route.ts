import { NextResponse } from 'next/server';
import { hashPassword, setSession } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { createSupabaseSignupClient } from '@/server/supabase-signup';
import { currentUser } from '@/server/auth';
import { getAuthRedirectUrl, getSignupNextPath, safeAuthReturnTo } from '@/server/auth-redirect';
import { getSupabaseAuthCooldownSeconds, getSupabaseAuthErrorMessage } from '@/server/auth-errors';

export async function POST(request: Request) {
  const parsed = await request.json().catch(() => null);
  const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed as Record<string, unknown>
    : null;
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (body?.role === 'admin') {
    return NextResponse.json({ error: 'Không thể đăng ký tài khoản Quản trị viên công khai.' }, { status: 403 });
  }

  if (!name || name.length > 100 || !/\p{L}/u.test(name)
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
    return NextResponse.json({ error: 'Thông tin đăng ký không hợp lệ.' }, { status: 422 });
  }

  let supabaseConfigured: boolean;
  try {
    supabaseConfigured = isSupabaseConfigured();
  } catch {
    return NextResponse.json({ error: 'Cấu hình Supabase Auth chưa đầy đủ. Kiểm tra URL và Publishable Key.' }, { status: 503 });
  }
  const isolatedJsonAuth = process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true';
  if (!supabaseConfigured && !isolatedJsonAuth) {
    return NextResponse.json({ error: 'Supabase Auth chưa được cấu hình trong worktree này. Thêm Project URL và Publishable Key vào .env.local rồi khởi động lại. Không tạo tài khoản local giả.' }, { status: 503 });
  }

  if (!supabaseConfigured && isolatedJsonAuth) {
    if (store.getUserByEmail(email)) {
      return NextResponse.json({ error: 'Email này đã được sử dụng.' }, { status: 409 });
    }
    const user = store.createUser({ name, email, role: 'member', password: hashPassword(password), downloadQuota: 10, downloadsUsed: 0 });
    await setSession(user.id);
    return NextResponse.json({ user: store.publicUser(user) }, { status: 201 });
  }

  let supabase;
  try {
    supabase = createSupabaseSignupClient();
  } catch {
    return NextResponse.json({ error: 'Không thể khởi tạo Supabase Auth. Kiểm tra cấu hình môi trường rồi thử lại.' }, { status: 503 });
  }

  let emailRedirectTo: string;
  try {
    emailRedirectTo = getAuthRedirectUrl(request, getSignupNextPath(safeAuthReturnTo(body?.returnTo)), '/auth/confirm');
  } catch {
    return NextResponse.json({ error: 'Địa chỉ callback email chưa được cấu hình cho môi trường này.' }, { status: 503 });
  }

  let data;
  let error;
  try {
    ({ data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo },
    }));
  } catch {
    return NextResponse.json({ error: 'Không nhận được phản hồi từ Supabase. Kiểm tra hộp thư trước khi thử đăng ký lại.' }, { status: 503 });
  }
  if (error) {
    const cooldownSeconds = getSupabaseAuthCooldownSeconds(error);
    const status = cooldownSeconds ? 429 : error.code === 'user_already_exists' ? 409 : 422;
    return NextResponse.json({
      error: getSupabaseAuthErrorMessage(error),
      ...(error.code ? { code: error.code } : {}),
      ...(cooldownSeconds ? { cooldownSeconds } : {}),
    }, { status });
  }

  if (!data.session) {
    return NextResponse.json({
      message: 'Nếu tài khoản chưa xác nhận, hãy kiểm tra đúng hộp thư của địa chỉ vừa nhập. Nếu tài khoản đã xác nhận, hãy đăng nhập; Supabase sẽ không gửi email xác nhận thêm.',
      needsEmailConfirmation: true,
    }, { status: 202 });
  }

  // When confirmation is disabled, signup returns a session immediately.
  // Persist it through the same cookie-backed client used by the rest of the app.
  const sessionClient = await createSupabaseServerClient();
  const { error: sessionError } = await sessionClient.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (sessionError) {
    return NextResponse.json({ error: 'Tài khoản đã được tạo nhưng chưa lưu được phiên đăng nhập. Hãy đăng nhập lại.' }, { status: 503 });
  }

  let user;
  try {
    user = await currentUser();
  } catch {
    user = undefined;
  }
  if (!user) {
    try { await sessionClient.auth.signOut(); } catch { /* Leave signup outcome to the actionable response below. */ }
    return NextResponse.json({ error: 'Tài khoản đã được tạo nhưng hồ sơ chưa sẵn sàng. Đừng đăng ký lại; hãy thử đăng nhập sau hoặc nhờ quản trị viên kiểm tra cấu hình hồ sơ Supabase.' }, { status: 503 });
  }
  return NextResponse.json({ user }, { status: 201 });
}
