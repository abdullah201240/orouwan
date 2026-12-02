import { apiGet } from "@/lib/api-client";
import type { Product, ProductQueryDto, PaginatedResponse } from "@/types";

const PRODUCTS_ENDPOINT = "/products";

export async function getProducts(
  query: ProductQueryDto = {},
): Promise<PaginatedResponse<Product>> {
  const params = new URLSearchParams();

  if (query.search) params.append("search", query.search);
  if (query.status) params.append("status", query.status);
  if (query.categoryId) params.append("categoryId", query.categoryId);
  if (query.fabricId) params.append("fabricId", query.fabricId);
  if (query.isFeatured !== undefined)
    params.append("isFeatured", query.isFeatured.toString());
  if (query.page) params.append("page", query.page.toString());
  if (query.limit) params.append("limit", query.limit.toString());
  if (query.sortBy) params.append("sortBy", query.sortBy);
  if (query.sortOrder) params.append("sortOrder", query.sortOrder);
  if (query.cursor) params.append("cursor", query.cursor);
  if (query.take) params.append("take", query.take.toString());

  const queryString = params.toString();
  const url = queryString
    ? `${PRODUCTS_ENDPOINT}?${queryString}`
    : PRODUCTS_ENDPOINT;

  return apiGet<PaginatedResponse<Product>>(url, {
    next: {
      revalidate: 60, // Revalidate every 60 seconds
      tags: ['products'], // Tag for targeted invalidation
    },
  });
}

export async function getProductBySlug(slug: string): Promise<Product> {
  return apiGet<Product>(`${PRODUCTS_ENDPOINT}/${slug}`, {
    next: {
      revalidate: 60, // Revalidate every 60 seconds
      tags: [`product-${slug}`], // Tag for targeted invalidation
    },
  });
}

export async function getNewArrivals(
  limit = 12,
): Promise<PaginatedResponse<Product>> {
  return getProducts({
    status: "active",
    limit,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
}

export async function getFeaturedProducts(
  limit = 8,
): Promise<PaginatedResponse<Product>> {
  return getProducts({
    status: "active",
    isFeatured: true,
    limit,
    sortBy: "sortOrder",
    sortOrder: "asc",
  });
}

export async function getProductsByCategory(
  categoryId: string,
  limit = 24,
  page = 1,
): Promise<PaginatedResponse<Product>> {
  return getProducts({
    status: "active",
    categoryId,
    limit,
    page,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
}

export async function searchProducts(
  query: string,
  filters?: Omit<ProductQueryDto, "search">,
): Promise<PaginatedResponse<Product>> {
  return getProducts({
    search: query,
    status: "active",
    ...filters,
  });
}

export interface SearchIndexProduct {
  id: string;
  name: string;
  slug: string;
  price: string;
  description?: string;
  category?: { name: string; slug: string };
  subcategory?: string;
  fabric?: { name: string };
  image?: string | null;
  categoryName?: string;
  categorySlug?: string;
  searchType?: string;
  variants?: Array<{
    id?: string | number;
    slug?: string;
    color?: { name: string };
    images?: Array<{ imageUrl: string }>;
    inventory?: Array<{ size: string; sku?: string; baseSku?: string }>;
  }>;
}

export interface SearchIndexCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export async function getSearchIndex(): Promise<{
  products: SearchIndexProduct[];
  categories: SearchIndexCategory[];
}> {
  return apiGet<{
    products: SearchIndexProduct[];
    categories: SearchIndexCategory[];
  }>(`${PRODUCTS_ENDPOINT}/search-index`, {
    next: { revalidate: 300, tags: ["products"] },
  });
}
