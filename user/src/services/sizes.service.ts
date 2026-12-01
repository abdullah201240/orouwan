import { apiGet } from "@/lib/api-client";

const SIZE_CHARTS_ENDPOINT = "/size-charts";

export interface SizeChartSize {
  size: string;
  [key: string]: string | number;
}

export interface SizeChart {
  id: string;
  name: string;
  slug: string;
  description?: string;
  unit: 'cm' | 'inch' | 'both';
  measurements: string[];
  sizes: SizeChartSize[];
  fitGuideImage?: string;
  categoryId?: string;
}

export interface SizeChartsResponse {
  data: SizeChart[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getSizeCharts(): Promise<SizeChartsResponse> {
  return apiGet<SizeChartsResponse>(
    `${SIZE_CHARTS_ENDPOINT}?status=active&limit=100`,
  );
}

export async function getSizeChartById(id: string): Promise<SizeChart | null> {
  try {
    return await apiGet<SizeChart>(`${SIZE_CHARTS_ENDPOINT}/${id}`);
  } catch (error) {
    return null;
  }
}

export async function getSizeChartByCategory(categoryId: string): Promise<SizeChart | null> {
  try {
    const response = await apiGet<SizeChartsResponse>(
      `${SIZE_CHARTS_ENDPOINT}?status=active&categoryId=${categoryId}&limit=1`,
    );
    return response.data[0] || null;
  } catch (error) {
    return null;
  }
}

export function extractUniqueSizes(sizeCharts: SizeChart[]): string[] {
  const sizeSet = new Set<string>();
  sizeCharts.forEach((chart) => {
    chart.sizes.forEach((s) => {
      sizeSet.add(s.size);
    });
  });
  return Array.from(sizeSet).sort();
}
