import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
export async function GET() { return NextResponse.json({ categories: store.getCategories().filter((item) => item.isActive) }); }
export async function POST(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); try { return NextResponse.json({ category: store.createCategory(await request.json()) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid category' }, { status: 422 }); } }
export async function PATCH(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); const body = await request.json(); const category = store.updateCategory(String(body.id), body.updates ?? {}); return category ? NextResponse.json({ category }) : NextResponse.json({ error: 'Category not found' }, { status: 404 }); }
export async function DELETE(request: Request) { const user = await currentUser(); if (user?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); const body = await request.json(); return NextResponse.json({ deleted: store.deleteCategory(String(body.id)) }); }
