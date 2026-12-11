export interface CatalogNavigationSubcategory {
  label: string;
  slug: string;
  count: number;
  href: string;
}

export interface CatalogNavigationCategory {
  id: string;
  slug: string;
  label: string;
  count: number;
  href: string;
  subcategories: CatalogNavigationSubcategory[];
}

export interface CatalogNavigationResponse {
  categories: CatalogNavigationCategory[];
  freeProductCount: number;
}
