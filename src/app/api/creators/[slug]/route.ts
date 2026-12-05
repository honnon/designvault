import { NextResponse } from 'next/server';
import { findPublicCreator, listPublicProducts, toPublicProduct } from '@/data-access/catalog';
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const slug = (await params).slug;
    const creator = await findPublicCreator(slug);
    if (!creator) return NextResponse.json({ error: 'Creator not found' }, { status: 404 });
    const products = (await listPublicProducts()).filter((item) =>
      item.creator.slug === creator.slug || item.creator.name === creator.name
    ).map(toPublicProduct);
    return NextResponse.json({ creator, products });
  } catch {
    return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 });
  }
}
