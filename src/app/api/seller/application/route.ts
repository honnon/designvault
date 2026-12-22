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
  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  const nationalId = typeof body?.nationalId === 'string' ? body.nationalId.trim() : '';
  const bankName = typeof body?.bankName === 'string' ? body.bankName.trim() : '';
  const bankAccountNumber = typeof body?.bankAccountNumber === 'string' ? body.bankAccountNumber.trim() : '';
  const bankAccountHolder = typeof body?.bankAccountHolder === 'string' ? body.bankAccountHolder.trim() : '';
  const acceptTerms = body?.acceptTerms === true;
  const specialty = typeof body?.specialty === 'string' ? body.specialty.trim() : '';
  const bio = typeof body?.bio === 'string' ? body.bio.trim() : '';
  const portfolioUrl = typeof body?.portfolioUrl === 'string' ? body.portfolioUrl.trim() : '';

  if (fullName.length < 3 || fullName.length > 120) return privateJson({ error: 'Họ tên cần có từ 3 đến 120 ký tự.' }, 422);
  if (!/^\d{12}$/.test(nationalId)) return privateJson({ error: 'Số CCCD cần đúng 12 chữ số.' }, 422);
  if (bankName.length < 2 || bankName.length > 100) return privateJson({ error: 'Tên ngân hàng cần có từ 2 đến 100 ký tự.' }, 422);
  if (!/^\d{6,19}$/.test(bankAccountNumber)) return privateJson({ error: 'Số tài khoản cần có từ 6 đến 19 chữ số.' }, 422);
  if (bankAccountHolder.length < 3 || bankAccountHolder.length > 120) return privateJson({ error: 'Tên chủ tài khoản cần có từ 3 đến 120 ký tự.' }, 422);
  if (!acceptTerms) return privateJson({ error: 'Vui lòng đọc và đồng ý điều khoản dành cho Seller.' }, 422);
  if (specialty.length < 2 || specialty.length > 100) {
    return NextResponse.json({ error: 'Chuyên môn cần có từ 2 đến 100 ký tự.' }, { status: 422 });
  }
  if (bio.length < 20 || bio.length > 2000) return privateJson({ error: 'Giới thiệu cần có từ 20 đến 2.000 ký tự.' }, 422);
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
    const { data: applicationId, error } = await supabase.rpc('submit_seller_application', {
      p_full_name: fullName,
      p_national_id: nationalId,
      p_bank_name: bankName,
      p_bank_account_number: bankAccountNumber,
      p_bank_account_holder: bankAccountHolder,
      p_specialty: specialty,
      p_bio: bio,
      p_portfolio_url: portfolioUrl,
      p_accept_terms: acceptTerms,
    });

    if (error) {
      if (error.code === '23505') return privateJson({ error: 'Bạn đã có yêu cầu seller đang chờ duyệt.' }, 409);
      return privateJson({ error: 'Không thể gửi yêu cầu seller. Vui lòng thử lại.' }, 422);
    }
    return privateJson({ application: {
      id: applicationId,
      portfolioUrl: portfolioUrl || null,
      specialty,
      bio,
      status: 'pending',
      createdAt: new Date().toISOString(),
    } }, 201);
  }

  return privateJson({ error: 'Hệ thống chưa có nơi lưu bảo mật cho CCCD và tài khoản ngân hàng.' }, 503);
}
