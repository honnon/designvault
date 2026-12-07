import { NextResponse } from 'next/server';
import { consumePasswordResetToken, updatePasswordForUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (password.length < 8) return NextResponse.json({ error: 'Mật khẩu cần có ít nhất 8 ký tự.' }, { status: 422 });
  if (isSupabaseConfigured()) {
    const tokenHash = typeof body?.token_hash === 'string' ? body.token_hash : typeof body?.token === 'string' ? body.token : '';
    const supabase = await createSupabaseServerClient();
    if (tokenHash) {
      const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (verifyError) return NextResponse.json({ error: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' }, { status: 422 });
    } else {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return NextResponse.json({ error: 'Phiên đặt lại mật khẩu đã hết hạn.' }, { status: 401 });
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return NextResponse.json({ error: error.message }, { status: 422 });
    return NextResponse.json({ ok: true });
  }
  const token = consumePasswordResetToken(String(body?.token ?? ''));
  if (!token) return NextResponse.json({ error: 'Token không hợp lệ hoặc mật khẩu quá ngắn' }, { status: 422 });
  updatePasswordForUser(token.userId, password);
  return NextResponse.json({ ok: true });
}
