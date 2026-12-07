import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { safeAuthReturnTo } from '@/server/auth-redirect';

const allowedTypes: EmailOtpType[] = ['signup','invite','magiclink','recovery','email_change','email'];

export async function GET(request: NextRequest) {
  const tokenHash=request.nextUrl.searchParams.get('token_hash');
  const type=request.nextUrl.searchParams.get('type') as EmailOtpType | null;
  const next=safeAuthReturnTo(request.nextUrl.searchParams.get('next'), '/login');
  const destination=new URL(next,request.url);
  if(!tokenHash||!type||!allowedTypes.includes(type)){
    destination.searchParams.set('authError','invalid-link');
    return NextResponse.redirect(destination);
  }
  try {
    const supabase=await createSupabaseServerClient();
    const {error}=await supabase.auth.verifyOtp({token_hash:tokenHash,type});
    if(error)destination.searchParams.set('authError','expired-link');
  } catch {
    destination.searchParams.set('authError','verification-failed');
  }
  return NextResponse.redirect(destination);
}
