import { apiClient } from './api';
import type { Popup, PopupQueryDto } from '@/types';

const POPUP_ENDPOINT = '/popup';

interface PaginatedPopups {
  data: Popup[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface CreatePopupDto {
  title: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  link?: string;
  enabled?: boolean;
  sortOrder?: number;
}

interface UpdatePopupDto {
  title?: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  link?: string;
  enabled?: boolean;
  sortOrder?: number;
}

/**
 * Fetch all popups with pagination
 */
export async function getPopups(query: PopupQueryDto = {}): Promise<PaginatedPopups> {
  const params = new URLSearchParams();
  
  if (query.enabled !== undefined) {
    params.append('enabled', String(query.enabled));
  }
  if (query.page) {
    params.append('page', query.page.toString());
  }
  if (query.limit) {
    params.append('limit', query.limit.toString());
  }

  const queryString = params.toString();
  const url = queryString ? `${POPUP_ENDPOINT}?${queryString}` : POPUP_ENDPOINT;
  
  const response = await apiClient.get<PaginatedPopups>(url);
  return response.data;
}

/**
 * Fetch a single popup by ID
 */
export async function getPopup(id: string): Promise<Popup> {
  const response = await apiClient.get<Popup>(`${POPUP_ENDPOINT}/${id}`);
  return response.data;
}

/**
 * Create a new popup
 */
export async function createPopup(data: CreatePopupDto): Promise<Popup> {
  const response = await apiClient.post<Popup>(POPUP_ENDPOINT, data);
  return response.data;
}

/**
 * Update a popup
 */
export async function updatePopup(id: string, data: UpdatePopupDto): Promise<Popup> {
  const response = await apiClient.patch<Popup>(`${POPUP_ENDPOINT}/${id}`, data);
  return response.data;
}

/**
 * Delete a popup
 */
export async function deletePopup(id: string): Promise<void> {
  await apiClient.delete<void>(`${POPUP_ENDPOINT}/${id}`);
}

/**
 * Upload popup image
 */
export async function uploadPopupImage(file: File): Promise<{ url: string; path: string }> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await apiClient.postFormData<{ url: string; path: string }>(
    `${POPUP_ENDPOINT}/upload-image`,
    formData
  );
  
  if (response.success && response.data) {
    return response.data;
  }
  
  const errorMessage = typeof response.error === 'string' ? response.error : 'Failed to upload image';
  throw new Error(errorMessage);
}
