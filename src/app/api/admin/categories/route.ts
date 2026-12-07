import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';

export async function GET() {
  const user = await currentUser();
  if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ categories: store.getCategories(), source: 'json-store' });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id,parent_id,name,slug,description,thumbnail_url,color,sort_order,is_active,created_at,updated_at')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) return NextResponse.json({ error: 'Không thể tải danh mục quản trị từ Supabase.' }, { status: 503 });
  return NextResponse.json({
    categories: (data ?? []).map((row) => ({
      id: row.id,
      parentId: row.parent_id ?? undefined,
      name: row.name,
      slug: row.slug,
      description: row.description,
      thumbnail: row.thumbnail_url ?? undefined,
      color: row.color ?? undefined,
      sortOrder: row.sort_order,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    source: 'supabase',
  });
}
