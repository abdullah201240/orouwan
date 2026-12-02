import { apiGet } from "@/lib/api-client";
import type { Discount, DiscountQueryDto } from "@/types";

const DISCOUNTS_ENDPOINT = "/discounts";

export async function getDiscounts(
  query: DiscountQueryDto = {},
): Promise<Discount[]> {
  const params = new URLSearchParams();

  if (query.isActive !== undefined) params.append("isActive", query.isActive.toString());
  if (query.categoryId) params.append("categoryId", query.categoryId);
  if (query.productId) params.append("productId", query.productId);
  if (query.page) params.append("page", query.page.toString());
  if (query.limit) params.append("limit", query.limit.toString());

  const queryString = params.toString();
  const url = queryString
    ? `${DISCOUNTS_ENDPOINT}?${queryString}`
    : DISCOUNTS_ENDPOINT;

  return apiGet<Discount[]>(url, {
    next: { revalidate: 60, tags: ["discounts"] },
  });
}
