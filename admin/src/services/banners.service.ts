import { apiClient } from './api';
import type { Banner, CreateBannerDto, UpdateBannerDto, BannerQueryDto } from '@/types';

const BANNERS_ENDPOINT = '/banners';

interface PaginatedBanners {
  data: Banner[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function getBanners(query: BannerQueryDto = {}): Promise<PaginatedBanners> {
  const params = new URLSearchParams();

  if (query.search) params.append('search', query.search);
  if (query.type) params.append('type', query.type);
  if (query.status) params.append('status', query.status);
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());
  if (query.sortBy) params.append('sortBy', query.sortBy);
  if (query.sortOrder) params.append('sortOrder', query.sortOrder);

  const queryString = params.toString();
  const url = queryString
    ? `${BANNERS_ENDPOINT}?${queryString}`
    : BANNERS_ENDPOINT;

  const response = await apiClient.get<PaginatedBanners>(url);
  return response.data;
}

export async function getBanner(id: string): Promise<Banner> {
  const response = await apiClient.get<Banner>(`${BANNERS_ENDPOINT}/${id}`);
  return response.data;
}

export async function createBanner(data: CreateBannerDto): Promise<Banner> {
  const response = await apiClient.post<Banner>(BANNERS_ENDPOINT, data);
  return response.data;
}

export async function updateBanner(id: string, data: UpdateBannerDto): Promise<Banner> {
  const response = await apiClient.patch<Banner>(`${BANNERS_ENDPOINT}/${id}`, data);
  return response.data;
}

export async function deleteBanner(id: string): Promise<void> {
  await apiClient.delete<void>(`${BANNERS_ENDPOINT}/${id}`);
}

export async function getBannerStats(): Promise<{
  total: number;
  active: number;
  inactive: number;
  scheduled: number;
}> {
  const response = await apiClient.get<{ total: number; active: number; inactive: number; scheduled: number }>(`${BANNERS_ENDPOINT}/stats`);
  return response.data;
}

export async function uploadBannerImage(file: File): Promise<{ url: string; path: string }> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await apiClient.postFormData<{ url: string; path: string }>(
    `${BANNERS_ENDPOINT}/upload-image`,
    formData
  );
  
  if (response.success && response.data) {
    return response.data;
  }
  
  const errorMessage = typeof response.error === 'string' ? response.error : 'Failed to upload image';
  throw new Error(errorMessage);
}
