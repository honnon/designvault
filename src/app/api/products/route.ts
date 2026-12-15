import { NextResponse } from 'next/server';
import { listPublicProducts, toPublicProduct } from '@/data-access/catalog';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const products = await listPublicProducts({
      query: params.get('q') ?? params.get('query'),
      category: params.get('category'),
      subcategory: params.get('sub') ?? params.get('subcategory'),
      software: params.get('software'),
      free: params.get('free'),
      priceModel: params.get('priceModel'),
      featured: params.get('featured'),
      sort: params.get('sort'),
    });
    const requestedLimit = Number(params.get('limit'));
    const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 8) : undefined;
    const result = limit ? products.slice(0, limit) : products;
    return NextResponse.json({ products: result.map(toPublicProduct) });
  } catch (error) {
    console.error('[api/products] Catalog request failed.', error);
    return NextResponse.json({ error: 'Catalog service is temporarily unavailable.' }, { status: 503 });
  }
}
