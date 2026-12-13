import { NextResponse } from 'next/server';
import { clearSession } from '@/server/auth';
import { createSupabaseAuthClient } from '@/server/supabase-auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';

export async function POST() {
  let supabaseError: string | undefined;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseAuthClient();
    const { error } = await supabase.auth.signOut();
    supabaseError = error?.message;
  }
  await clearSession();
  if (supabaseError) {
    console.error('Supabase sign-out failed:', supabaseError);
    return NextResponse.json({ error: 'Không thể đăng xuất khỏi Supabase.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
