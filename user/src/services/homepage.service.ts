import { apiGet } from "@/lib/api-client";
import type { HomepageData } from "@/types";

const HOMEPAGE_ENDPOINT = "/homepage";

export async function getHomepageData(): Promise<HomepageData> {
  return apiGet<HomepageData>(HOMEPAGE_ENDPOINT, {
    next: {
      tags: ['homepage'], // Tag for targeted revalidation
    },
  });
}
