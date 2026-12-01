import { apiClient } from './api';
import type { Color } from '@/types';

interface PaginatedColors {
  data: Color[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class ColorsService {
  async getColors(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<PaginatedColors> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const query = queryParams.toString();
    const endpoint = `/colors${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedColors>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch colors');
  }

  async getColor(id: string): Promise<Color | null> {
    try {
      const result = await apiClient.get<Color>(`/colors/${id}`);
      
      if (result.success && result.data) {
        return result.data;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async createColor(color: {
    name: string;
    slug: string;
    hexCode: string;
    description?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const result = await apiClient.post<{ id: string }>('/colors', color);
      
      if (result.success && result.data) {
        return {
          success: true,
          id: result.data.id,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to create color'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to create color'
      };
    }
  }

  async updateColor(id: string, color: {
    name?: string;
    slug?: string;
    hexCode?: string;
    description?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.put(`/colors/${id}`, color);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to update color'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to update color'
      };
    }
  }

  async deleteColor(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/colors/${id}`);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to delete color'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to delete color'
      };
    }
  }
}

export const colorsService = new ColorsService();
