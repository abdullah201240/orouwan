import { apiClient } from './api';
import type { Subcategory, Category } from '@/types';

interface PaginatedSubcategories {
  data: Subcategory[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class SubcategoriesService {
  async getSubcategories(params?: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<PaginatedSubcategories> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.categoryId) queryParams.set('categoryId', params.categoryId);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const query = queryParams.toString();
    const endpoint = `/subcategories${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedSubcategories>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch subcategories');
  }

  async getSubcategory(id: string): Promise<Subcategory | null> {
    try {
      const result = await apiClient.get<Subcategory>(`/subcategories/${id}`);
      
      if (result.success && result.data) {
        return result.data;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async createSubcategory(subcategory: {
    name: string;
    slug: string;
    categoryId: string;
    description?: string;
    pageTitle?: string;
    status?: string;
    sortOrder?: number;
  }): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const result = await apiClient.post<{ id: string }>('/subcategories', subcategory);
      
      if (result.success && result.data) {
        return {
          success: true,
          id: result.data.id,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to create subcategory'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async updateSubcategory(id: string, subcategory: {
    name?: string;
    slug?: string;
    categoryId?: string;
    description?: string;
    pageTitle?: string;
    status?: 'active' | 'draft' | 'inactive';
    sortOrder?: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.put(`/subcategories/${id}`, subcategory);
      
      if (result.success) {
        return {
          success: true,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to update subcategory'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async deleteSubcategory(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/subcategories/${id}`);
      
      if (result.success) {
        return {
          success: true,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to delete subcategory'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async uploadSubcategoryImage(id: string, file: File): Promise<{ success: boolean; error?: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const result = await apiClient.postFormData(`/subcategories/${id}/image`, formData);
      return {
        success: result.success,
        error: result.error
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async deleteSubcategoryImage(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/subcategories/${id}/image`);
      return {
        success: result.success,
        error: result.error
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async getCategories(): Promise<Category[]> {
    try {
      const result = await apiClient.get<{ data: Category[] }>('/categories?limit=100&status=active');
      
      if (result.success && result.data) {
        return result.data.data || [];
      }
      
      return [];
    } catch {
      return [];
    }
  }
}

export const subcategoriesService = new SubcategoriesService();
export default subcategoriesService;
