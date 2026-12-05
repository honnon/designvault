import { NextResponse } from 'next/server';
import { UI_STRINGS } from '@/constants/ui-strings';
import { getSupabaseConfig } from '@/server/supabase-rest';
import { listPublicArticles } from '@/data-access/catalog';

export async function GET() {
  try {
    return NextResponse.json({ articles: await listPublicArticles(), source: getSupabaseConfig() ? 'supabase' : 'static-seed' });
  } catch {
    return NextResponse.json({ error: 'Content service is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST() {
  return NextResponse.json({ error: `${UI_STRINGS.notImplemented} — Article CMS chưa có persistence.` }, { status: 501 });
}
