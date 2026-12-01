import { apiGet } from "@/lib/api-client";

const FABRICS_ENDPOINT = "/fabrics";

export interface Fabric {
  id: string;
  name: string;
  slug: string;
  status: string;
}

export interface FabricsResponse {
  data: Fabric[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getFabrics(): Promise<FabricsResponse> {
  return apiGet<FabricsResponse>(`${FABRICS_ENDPOINT}?status=active&limit=100`);
}
