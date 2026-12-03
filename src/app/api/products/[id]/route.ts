import { NextResponse } from 'next/server';
import { getCatalogProduct, toPublicProduct } from '@/data-access/catalog';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const product = getCatalogProduct((await params).id);
  return product
    ? NextResponse.json({ product: toPublicProduct(product) })
    : NextResponse.json({ error: 'Product not found' }, { status: 404 });
}
