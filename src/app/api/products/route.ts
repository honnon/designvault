import { NextResponse } from 'next/server';
import { filterCatalogProducts, toPublicProduct } from '@/data-access/catalog';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const products = filterCatalogProducts({
    query: params.get('q') ?? params.get('query'),
    category: params.get('category'),
    software: params.get('software'),
    free: params.get('free'),
    priceModel: params.get('priceModel'),
    featured: params.get('featured'),
    sort: params.get('sort'),
  }).map(toPublicProduct);
  return NextResponse.json({ products });
}
