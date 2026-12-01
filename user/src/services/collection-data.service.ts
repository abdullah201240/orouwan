import { apiGet } from "@/lib/api-client";
import type { Product, Discount } from "@/types";

export interface CollectionDataResponse {
  products: Product[];
  categories: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    image?: string;
    sortOrder: number;
  }[];
  discounts: Discount[];
  filterColors: { name: string; hex: string }[];
  filterSizes: string[];
  filterFabrics: string[];
  meta: {
    total: number;
    cursor: string | null;
    hasNextPage: boolean;
    take: number;
  };
}

const INITIAL_LOAD = 24;

export async function getCollectionData(params: {
  slug: string;
  sortBy?: string;
  sortOrder?: string;
  take?: number;
  cursor?: string;
  daysAgo?: number;
}): Promise<CollectionDataResponse> {
  const queryParams = new URLSearchParams();
  queryParams.append("slug", params.slug);
  queryParams.append("sortBy", params.sortBy || "createdAt");
  queryParams.append("sortOrder", params.sortOrder || "desc");
  queryParams.append("take", (params.take || INITIAL_LOAD).toString());

  if (params.cursor) queryParams.append("cursor", params.cursor);
  if (params.daysAgo) queryParams.append("daysAgo", params.daysAgo.toString());

  return apiGet<CollectionDataResponse>(
    `/products/collection-data?${queryParams.toString()}`,
    {
      next: {
        revalidate: 300,
        tags: ["collection-data", `collection-${params.slug}`],
      },
    }
  );
}
