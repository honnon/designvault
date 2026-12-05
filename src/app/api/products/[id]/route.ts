import { NextResponse } from 'next/server';
import { findPublicProduct, toPublicProduct } from '@/data-access/catalog';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const product = await findPublicProduct((await params).id);
    return product
      ? NextResponse.json({ product: toPublicProduct(product) })
      : NextResponse.json({ error: 'Product not found' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 });
  }
}
