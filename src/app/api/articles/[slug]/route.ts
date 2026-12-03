import { NextResponse } from 'next/server';
import { getArticle } from '@/data-access/catalog';

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const article = getArticle((await params).slug);
  return article
    ? NextResponse.json({ article, source: 'static-seed' })
    : NextResponse.json({ error: 'Article not found' }, { status: 404 });
}
