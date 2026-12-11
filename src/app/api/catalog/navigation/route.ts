import { NextResponse } from 'next/server';
import { CATALOG_CATEGORIES } from '@/constants/catalog-navigation';
import { listPublicCategories, listPublicProducts } from '@/data-access/catalog';

function slugify(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export async function GET() {
  try {
    const [categories, products] = await Promise.all([listPublicCategories(), listPublicProducts()]);
    const navigation = CATALOG_CATEGORIES.flatMap((definition) => {
      const category = categories.find((item) => item.isActive && item.slug === definition.id);
      if (!category) return [];

      const categoryProducts = products.filter((product) => product.category === category.name || product.category === category.slug);
      if (!categoryProducts.length) return [];

      const counts = new Map<string, number>();
      for (const product of categoryProducts) {
        const childLabel = product.subcategory?.trim() || product.categoryTag?.trim();
        if (childLabel) counts.set(childLabel, (counts.get(childLabel) ?? 0) + 1);
      }

      const categoryHref = `/explore?category=${encodeURIComponent(category.slug)}`;
      return [{
        id: category.id,
        slug: category.slug,
        label: category.name,
        count: categoryProducts.length,
        href: categoryHref,
        subcategories: Array.from(counts, ([label, count]) => ({
          label,
          slug: slugify(label),
          count,
          href: `${categoryHref}&sub=${encodeURIComponent(slugify(label))}`,
        })),
      }];
    });

    const freeProductCount = products.filter((product) => product.isFree || product.price.rawVnd === 0).length;
    return NextResponse.json({ categories: navigation, freeProductCount });
  } catch (error) {
    console.error('[api/catalog/navigation] Navigation request failed.', error);
    return NextResponse.json({ error: 'Không thể tải danh mục tài nguyên.' }, { status: 503 });
  }
}
