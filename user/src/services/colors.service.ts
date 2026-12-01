import { apiGet } from "@/lib/api-client";

const COLORS_ENDPOINT = "/colors";

export interface Color {
  id: string;
  name: string;
  slug: string;
  hexCode: string;
  status: string;
  sortOrder: number;
}

export interface ColorsResponse {
  data: Color[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getColors(): Promise<ColorsResponse> {
  return apiGet<ColorsResponse>(`${COLORS_ENDPOINT}?status=active&limit=100`);
}
