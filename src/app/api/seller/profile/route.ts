import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';
import type { PublicUpdate } from '@/types/supabase';

async function sellerUser() {
  const user = await currentUser();
  return user && ['seller', 'admin'].includes(user.role) ? user : undefined;
}

export async function GET() {
  const user = await sellerUser();
  if (!user) return NextResponse.json({ error: 'Cần đăng nhập bằng tài khoản Seller.' }, { status: 403 });
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'Hồ sơ cửa hàng cần kết nối Supabase.' }, { status: 503 });

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('creator_profiles')
    .select('id,slug,name,handle,bio,avatar_url,location,featured,created_at,updated_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: 'Không thể tải hồ sơ cửa hàng.' }, { status: 503 });
  if (!data) return NextResponse.json({ error: 'Hồ sơ Seller chưa được khởi tạo. Vui lòng liên hệ Admin.' }, { status: 404 });

  return NextResponse.json({ profile: {
    id: data.id,
    slug: data.slug,
    name: data.name,
    handle: data.handle,
    bio: data.bio,
    avatarUrl: data.avatar_url,
    location: data.location ?? '',
    featured: data.featured,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  } }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PATCH(request: Request) {
  const user = await sellerUser();
  if (!user) return NextResponse.json({ error: 'Cần đăng nhập bằng tài khoản Seller.' }, { status: 403 });
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'Hồ sơ cửa hàng cần kết nối Supabase.' }, { status: 503 });

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const handle = typeof body?.handle === 'string' ? body.handle.trim().replace(/^@+/, '') : '';
  const bio = typeof body?.bio === 'string' ? body.bio.trim() : '';
  const location = typeof body?.location === 'string' ? body.location.trim() : '';
  const avatarUrl = typeof body?.avatarUrl === 'string' ? body.avatarUrl.trim() : '';

  if (name.length < 2 || name.length > 80) return NextResponse.json({ error: 'Tên cửa hàng cần từ 2 đến 80 ký tự.' }, { status: 422 });
  if (!/^[a-zA-Z0-9._-]{2,40}$/.test(handle)) return NextResponse.json({ error: 'Tên định danh chỉ dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.' }, { status: 422 });
  if (bio.length > 2000 || location.length > 120) return NextResponse.json({ error: 'Giới thiệu tối đa 2.000 ký tự và địa điểm tối đa 120 ký tự.' }, { status: 422 });
  if (avatarUrl) {
    try {
      const url = new URL(avatarUrl);
      if (url.protocol !== 'https:') throw new Error('HTTPS required');
    } catch {
      return NextResponse.json({ error: 'Ảnh đại diện cần là đường dẫn HTTPS hợp lệ.' }, { status: 422 });
    }
  }

  const supabase = await createSupabaseServerClient();
  const updates: PublicUpdate<'creator_profiles'> = { name, handle: `@${handle}`, bio, location: location || null, updated_at: new Date().toISOString() };
  if (avatarUrl) updates.avatar_url = avatarUrl;
  const { data, error } = await supabase.from('creator_profiles').update(updates).eq('user_id', user.id)
    .select('id,slug,name,handle,bio,avatar_url,location,featured,created_at,updated_at').maybeSingle();
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'Tên định danh này đã được cửa hàng khác sử dụng.' }, { status: 409 });
    return NextResponse.json({ error: 'Không thể lưu hồ sơ cửa hàng.' }, { status: 422 });
  }
  if (!data) return NextResponse.json({ error: 'Hồ sơ Seller chưa được khởi tạo. Vui lòng liên hệ Admin.' }, { status: 404 });
  return NextResponse.json({ profile: { id: data.id, slug: data.slug, name: data.name, handle: data.handle, bio: data.bio, avatarUrl: data.avatar_url, location: data.location ?? '', featured: data.featured, createdAt: data.created_at, updatedAt: data.updated_at } });
}
