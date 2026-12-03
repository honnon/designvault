import { NextResponse } from 'next/server';
import { UI_STRINGS } from '@/constants/ui-strings';
import { getArticles } from '@/data-access/catalog';

export async function GET() {
  return NextResponse.json({ articles: getArticles(), source: 'static-seed', persistence: UI_STRINGS.notImplemented });
}

export async function POST() {
  return NextResponse.json({ error: `${UI_STRINGS.notImplemented} — Article CMS chưa có persistence.` }, { status: 501 });
}
