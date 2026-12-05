import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { listPublicCategories } from '@/data-access/catalog';
import { isSupabaseConfigured } from '@/server/supabase-rest';
export async function GET() {
  try { return NextResponse.json({ categories: await listPublicCategories() }); }
  catch { return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 }); }
}
export async function POST(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); if (isSupabaseConfigured()) return NextResponse.json({ error: 'Category writes are not connected to Supabase Auth yet.' }, { status: 501 }); try { return NextResponse.json({ category: store.createCategory(await request.json()) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid category' }, { status: 422 }); } }
export async function PATCH(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); if (isSupabaseConfigured()) return NextResponse.json({ error: 'Category writes are not connected to Supabase Auth yet.' }, { status: 501 }); const body = await request.json(); const category = store.updateCategory(String(body.id), body.updates ?? {}); return category ? NextResponse.json({ category }) : NextResponse.json({ error: 'Category not found' }, { status: 404 }); }
export async function DELETE(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); if (isSupabaseConfigured()) return NextResponse.json({ error: 'Category writes are not connected to Supabase Auth yet.' }, { status: 501 }); const body = await request.json(); return NextResponse.json({ deleted: store.deleteCategory(String(body.id)) }); }
