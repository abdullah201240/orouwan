import { apiGet } from "@/lib/api-client";
import type {
  Category,
  CategoryQueryDto,
  PaginatedResponse,
  NavigationItem,
} from "@/types";

const CATEGORIES_ENDPOINT = "/categories";

export async function getCategories(
  query: CategoryQueryDto = {},
): Promise<PaginatedResponse<Category>> {
  const params = new URLSearchParams();

  if (query.search) params.append("search", query.search);
  if (query.status) params.append("status", query.status);
  if (query.page) params.append("page", query.page.toString());
  if (query.limit) params.append("limit", query.limit.toString());
  if (query.sortBy) params.append("sortBy", query.sortBy);
  if (query.sortOrder) params.append("sortOrder", query.sortOrder);

  const queryString = params.toString();
  const url = queryString
    ? `${CATEGORIES_ENDPOINT}?${queryString}`
    : CATEGORIES_ENDPOINT;

  return apiGet<PaginatedResponse<Category>>(url, {
    next: { revalidate: 300, tags: ["categories"] },
  });
}

export async function getFeaturedCategories(
  limit = 3,
): Promise<PaginatedResponse<Category>> {
  return getCategories({
    status: "active",
    limit,
    sortBy: "sortOrder",
    sortOrder: "asc",
  });
}

export async function getNavigation(): Promise<NavigationItem[]> {
  return apiGet<NavigationItem[]>(`${CATEGORIES_ENDPOINT}/navigation`, {
    next: { revalidate: 300, tags: ["navigation", "categories"] },
  });
}
