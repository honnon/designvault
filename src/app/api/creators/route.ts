import { NextResponse } from 'next/server';
import { listPublicCreators } from '@/data-access/catalog';
export async function GET() {
  try { return NextResponse.json({ creators: await listPublicCreators() }); }
  catch { return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 }); }
}
