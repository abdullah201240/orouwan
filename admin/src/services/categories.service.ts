import { apiClient } from './api';
import type { Category } from '@/types';

interface PaginatedCategories {
  data: Category[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class CategoriesService {
  async getCategories(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Promise<PaginatedCategories> {
    const queryParams = new URLSearchParams();
    
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.search) queryParams.set('search', params.search);
    if (params?.status) queryParams.set('status', params.status);
    if (params?.sortBy) queryParams.set('sortBy', params.sortBy);
    if (params?.sortOrder) queryParams.set('sortOrder', params.sortOrder);

    const query = queryParams.toString();
    const endpoint = `/categories${query ? `?${query}` : ''}`;

    const result = await apiClient.get<PaginatedCategories>(endpoint);
    
    if (result.success && result.data) {
      return result.data;
    }

    throw new Error(result.error || 'Failed to fetch categories');
  }

  async getCategory(id: string): Promise<Category | null> {
    try {
      const result = await apiClient.get<Category>(`/categories/${id}`);
      
      if (result.success && result.data) {
        return result.data;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  async createCategory(category: Partial<Category>): Promise<{ success: boolean; id?: string; error?: string }> {
    try {
      const result = await apiClient.post<{ id: string }>('/categories', category);
      
      if (result.success && result.data) {
        return {
          success: true,
          id: result.data.id,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to create category'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async updateCategory(id: string, category: Partial<Category>): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.put(`/categories/${id}`, category);
      
      if (result.success) {
        return {
          success: true,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to update category'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async deleteCategory(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/categories/${id}`);
      
      if (result.success) {
        return {
          success: true,
          error: undefined
        };
      }
      
      return {
        success: false,
        error: result.error || 'Failed to delete category'
      };
    } catch {
      return {
        success: false,
        error: 'Unknown error occurred'
      };
    }
  }

  async uploadCategoryImage(id: string, file: File): Promise<{ success: boolean; error?: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const result = await apiClient.postFormData(`/categories/${id}/image`, formData);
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

  async deleteCategoryImage(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await apiClient.delete(`/categories/${id}/image`);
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
}

export const categoriesService = new CategoriesService();
export default categoriesService;
