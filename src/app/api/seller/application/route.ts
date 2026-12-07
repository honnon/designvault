import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import { store } from '@/server/store';

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function GET() {
  const user = await currentUser();
  if (!user) return privateJson({ error: 'Unauthorized' }, 401);

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('seller_applications')
      .select('id,portfolio_url,specialty,bio,status,rejection_reason,created_at,reviewed_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) return privateJson({ error: 'Không thể tải trạng thái đăng ký seller.' }, 503);
    return privateJson({ application: data ? {
      id: data.id,
      portfolioUrl: data.portfolio_url,
      specialty: data.specialty,
      bio: data.bio,
      status: data.status,
      rejectionReason: data.rejection_reason,
      createdAt: data.created_at,
      reviewedAt: data.reviewed_at,
    } : null });
  }

  const application = store.getSellerApplications()
    .filter((item) => item.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  return privateJson({ application });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'member' && user.role !== 'user') {
    return NextResponse.json({ error: 'Tài khoản này không thể gửi yêu cầu seller.' }, { status: 409 });
  }

  const body = await request.json().catch(() => null);
  const specialty = typeof body?.specialty === 'string' ? body.specialty.trim() : '';
  const bio = typeof body?.bio === 'string' ? body.bio.trim() : '';
  const portfolioUrl = typeof body?.portfolioUrl === 'string' ? body.portfolioUrl.trim() : '';

  if (specialty.length < 2 || specialty.length > 100) {
    return NextResponse.json({ error: 'Chuyên môn cần có từ 2 đến 100 ký tự.' }, { status: 422 });
  }
  if (bio.length > 2000) return NextResponse.json({ error: 'Giới thiệu không được vượt quá 2.000 ký tự.' }, { status: 422 });
  if (portfolioUrl) {
    try {
      const url = new URL(portfolioUrl);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Invalid URL protocol');
    } catch {
      return NextResponse.json({ error: 'Link portfolio cần là URL http hoặc https hợp lệ.' }, { status: 422 });
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('seller_applications').insert({
      user_id: user.id,
      portfolio_url: portfolioUrl || null,
      specialty,
      bio,
    }).select('id,portfolio_url,specialty,bio,status,rejection_reason,created_at,reviewed_at').single();

    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'Bạn đã có yêu cầu seller đang chờ duyệt.' }, { status: 409 });
      return NextResponse.json({ error: 'Không thể gửi yêu cầu seller. Vui lòng thử lại.' }, { status: 422 });
    }
    return NextResponse.json({ application: {
      id: data.id,
      portfolioUrl: data.portfolio_url,
      specialty: data.specialty,
      bio: data.bio,
      status: data.status,
      rejectionReason: data.rejection_reason,
      createdAt: data.created_at,
      reviewedAt: data.reviewed_at,
    } }, { status: 201 });
  }

  try {
    const application = store.submitSellerApplication(user.id, { specialty, portfolioUrl, bio });
    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Không thể gửi yêu cầu seller.' }, { status: 409 });
  }
}
