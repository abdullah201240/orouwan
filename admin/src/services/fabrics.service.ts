import { apiClient } from './api';
import type { Fabric } from '@/types';

interface PaginatedFabrics {
  data: Fabric[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class FabricsService {
  async getFabrics(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<PaginatedFabrics> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const query = queryParams.toString();
    const endpoint = `/fabrics${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedFabrics>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch fabrics');
  }

  async getFabric(id: string): Promise<Fabric | null> {
    try {
      const result = await apiClient.get<Fabric>(`/fabrics/${id}`);
      
      if (result.success && result.data) {
        return result.data;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async createFabric(fabric: {
    name: string;
    slug?: string;
    description?: string;
    composition?: string;
    weight?: string;
    width?: string;
    image?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const result = await apiClient.post<{ id: string }>('/fabrics', fabric);
      
      if (result.success && result.data) {
        return {
          success: true,
          id: result.data.id,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to create fabric'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to create fabric'
      };
    }
  }

  async updateFabric(id: string, fabric: {
    name?: string;
    slug?: string;
    description?: string;
    composition?: string;
    weight?: string;
    width?: string;
    image?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.put(`/fabrics/${id}`, fabric);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to update fabric'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to update fabric'
      };
    }
  }

  async deleteFabric(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/fabrics/${id}`);
      
      if (result.success) {
        return { success: true };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to delete fabric'
      };
    } catch {
      return {
        success: false,
        error: 'Failed to delete fabric'
      };
    }
  }
}

export const fabricsService = new FabricsService();
