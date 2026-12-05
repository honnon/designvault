import { NextResponse } from 'next/server';
import { findPublicArticle } from '@/data-access/catalog';
import { getSupabaseConfig } from '@/server/supabase-rest';

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const article = await findPublicArticle((await params).slug);
    return article
      ? NextResponse.json({ article, source: getSupabaseConfig() ? 'supabase' : 'static-seed' })
      : NextResponse.json({ error: 'Article not found' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'Content service is temporarily unavailable.' }, { status: 503 });
  }
}
