import { apiClient } from './api';
import type { SizeChart } from '@/types';

interface PaginatedSizeCharts {
  data: SizeChart[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class SizeChartsService {
  async getSizeCharts(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    categoryId?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<PaginatedSizeCharts> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.categoryId) queryParams.set('categoryId', params.categoryId);
    if (params?.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const query = queryParams.toString();
    const endpoint = `/size-charts${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedSizeCharts>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch size charts');
  }

  async getSizeChart(id: string): Promise<SizeChart | null> {
    try {
      const result = await apiClient.get<SizeChart>(`/size-charts/${id}`);
      
      if (result.success && result.data) {
        return result.data;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async createSizeChart(sizeChart: {
    name: string;
    slug?: string;
    description?: string;
    unit: 'cm' | 'inch' | 'both';
    measurements: string[];
    sizes: any[];
    fitGuideImage?: string;
    categoryId?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const result = await apiClient.post<{ id: string }>('/size-charts', sizeChart);
      
      if (result.success && result.data) {
        return {
          success: true,
          id: result.data.id,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to create size chart'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to create size chart'
      };
    }
  }

  async updateSizeChart(id: string, sizeChart: {
    name?: string;
    slug?: string;
    description?: string;
    unit?: 'cm' | 'inch' | 'both';
    measurements?: string[];
    sizes?: any[];
    fitGuideImage?: string;
    categoryId?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.put(`/size-charts/${id}`, sizeChart);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to update size chart'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to update size chart'
      };
    }
  }

  async deleteSizeChart(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/size-charts/${id}`);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to delete size chart'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to delete size chart'
      };
    }
  }
}

export const sizeChartsService = new SizeChartsService();
