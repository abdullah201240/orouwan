/**
 * Products service layer
 * Handles all product-related data operations with real API integration
 */

import { apiClient } from './api';
import { authService } from './auth.service';
import type { ProductFilter } from '@/types/product.types';
import type { Product, ProductStats } from '@/types/models';

export interface CreateProductDto {
  name: string;
  slug?: string;
  shortDescription?: string;
  longDescription?: string;
  description?: string; // Deprecated - kept for backward compatibility
  price: number;
  categoryId: number;
  subcategory?: string;
  fabricId?: number;
  sizeChartId?: number;
  status?: 'draft' | 'active' | 'archived';
  pageTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  sortOrder?: number;
  variants: {
    colorId: number;
    slug?: string;
    defaultImageIndex?: number;
    images?: string[];
    inventory: {
      size: string;
      sku?: string;
      barcode?: string;
      stock?: number;
      buyingPrice?: number;
    }[];
  }[];
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

export const productsService = {
  /**
   * Get all products with optional filtering and pagination
   */
  async getAll(filters?: ProductFilter & { page?: number; limit?: number }): Promise<{
    data: Product[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const response = await apiClient.get<{
      data: Product[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>('/products', {
      search: filters?.search,
      status: filters?.status !== 'all' ? filters?.status : undefined,
      categoryId: filters?.category !== 'all' ? filters?.category : undefined,
      sortBy: filters?.sortBy,
      sortOrder: filters?.sortOrder,
      page: filters?.page || 1,
      limit: filters?.limit || 10,
    });
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to fetch products');
    }
    return response.data;
  },

  async getById(id: string): Promise<Product> {
    const response = await apiClient.get<Product>(`/products/admin/${id}`);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to fetch product');
    }
    return response.data;
  },

  async getBySlug(slug: string): Promise<Product> {
    const response = await apiClient.get<Product>(`/products/${slug}`);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to fetch product');
    }
    return response.data;
  },

  async create(data: CreateProductDto): Promise<Product> {
    const response = await apiClient.post<Product>('/products', data);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to create product');
    }
    return response.data;
  },

  async update(id: string, data: UpdateProductDto): Promise<Product> {
    const response = await apiClient.patch<Product>(`/products/${id}`, data);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to update product');
    }
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/products/${id}`);
  },

  async uploadImage(file: File): Promise<{ url: string; path: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.postFormData<{ url: string; path: string }>(
      '/products/upload-image',
      formData,
    );
    if (response.success && response.data) return response.data;
    throw new Error(response.error || 'Failed to upload image');
  },

  async deleteImage(filePath: string): Promise<void> {
    await apiClient.delete(`/products/images/${encodeURIComponent(filePath)}`);
  },

  async getStats(): Promise<ProductStats> {
    const response = await apiClient.get<ProductStats>('/products/stats');
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to fetch product statistics');
    }
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────
  // WORLD-CLASS ATOMIC: Create product + images in a single multipart request
  //
  // Zero space loss guarantee:
  //   • Images are uploaded first to permanent storage (ImageKit)
  //   • Product is then saved to DB inside a Prisma transaction
  //   • If DB transaction fails → ALL images are deleted (rollback)
  //   • If image upload fails → DB is NEVER touched
  //   • Impossible to have storage without DB, or DB without storage
  //
  // @param data          Product DTO (JSON)
  // @param imagesByColor Map<colorId, File[]>  — images per colour variant
  // @param onProgress    Optional 0-100 progress callback
  // ─────────────────────────────────────────────────────────────────────────
  async createWithImages(
    data: CreateProductDto,
    imagesByColor: Map<string, File[]>,
    onProgress?: (percent: number) => void,
  ): Promise<Product> {
    const formData = new FormData();

    // Product data as JSON field
    formData.append('productData', JSON.stringify(data));

    // Image metadata + actual file blobs
    const imagesMetadata: Array<{
      fieldname: string;
      colorId: string;
      sortOrder: number;
    }> = [];
    let fileIndex = 0;

    for (const [colorId, files] of imagesByColor.entries()) {
      files.forEach((file, sortOrder) => {
        const fieldname = `file_${fileIndex}`;
        formData.append(fieldname, file);
        imagesMetadata.push({ fieldname, colorId, sortOrder });
        fileIndex++;
      });
    }
    // Always send imagesMetadata (even if empty array) so server knows it's a proper atomic request
    formData.append('imagesMetadata', JSON.stringify(imagesMetadata));

    onProgress?.(5);

    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

    return new Promise<Product>((resolve, reject) => {
      // Check authentication before proceeding
      if (!authService.isAuthenticated()) {
        reject(new Error('Not authenticated. Please login first.'));
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${apiBase}/products/create-with-images`, true);
      xhr.withCredentials = true;
      xhr.timeout = 180_000; // 3 min hard limit

      // Real upload progress: 5% → 85%
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = 5 + Math.round((e.loaded / e.total) * 80);
          onProgress?.(pct);
        }
      };

      xhr.onload = () => {
        onProgress?.(95);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            onProgress?.(100);
            resolve(JSON.parse(xhr.responseText) as Product);
          } catch {
            reject(new Error('Server returned invalid JSON'));
          }
        } else {
          let msg = `Upload failed (HTTP ${xhr.status})`;
          try {
            const body = JSON.parse(xhr.responseText);
            msg = body.message || body.error || msg;
          } catch {
            /* ignore */
          }
          reject(new Error(msg));
        }
      };

      xhr.onerror = () =>
        reject(new Error('Network error — check your connection and try again'));
      xhr.ontimeout = () =>
        reject(new Error('Upload timed out — try with fewer or smaller images'));

      xhr.send(formData);
    });
  },

  // ─── Legacy Phase-2 helpers (kept for backward compat) ──────────────────

  async createDraft(data: CreateProductDto): Promise<{
    productId: string;
    status: string;
    uploadStatus: string;
    message: string;
  }> {
    const response = await apiClient.post<{
      productId: string;
      status: string;
      uploadStatus: string;
      message: string;
    }>('/products/draft', data);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to create product draft');
    }
    return response.data;
  },

  async uploadProductImages(
    productId: string,
    files: File[],
    variantIds: string[],
  ): Promise<{
    success: boolean;
    productId: string;
    uploadedCount: number;
    message: string;
  }> {
    const formData = new FormData();
    files.forEach((file, index) => {
      formData.append(`image-${variantIds[index] || variantIds[0]}`, file);
    });
    const response = await apiClient.postFormDataWithTimeout<{
      success: boolean;
      productId: string;
      uploadedCount: number;
      message: string;
    }>(`/products/${productId}/upload-images`, formData, 60_000);
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to upload images');
    }
    return response.data;
  },

  async finalizeProduct(productId: string): Promise<Product> {
    const response = await apiClient.post<Product>(
      `/products/${productId}/finalize`,
    );
    if (!response.success || !response.data) {
      throw new Error(response.error || 'Failed to finalize product');
    }
    return response.data;
  },

  // ─────────────────────────────────────────────────────────────────────────
  // WORLD-CLASS ATOMIC: Update product + images in a single multipart request
  //
  // Zero space loss guarantee:
  //   • New images are uploaded first to permanent storage (ImageKit)
  //   • Product is then updated inside a Prisma transaction
  //   • If DB transaction fails → ALL new images are deleted (rollback)
  //   • If image upload fails → DB is NEVER touched
  //
  // @param data          Product DTO (JSON)
  // @param imagesByColor Map<colorId, File[]>  — NEW images per colour variant
  // @param onProgress    Optional 0-100 progress callback
  // ─────────────────────────────────────────────────────────────────────────
  async updateWithImages(
    productId: string,
    data: UpdateProductDto & { _existingImages?: string[] },
    imagesByColor: Map<string, File[]>,
    onProgress?: (percent: number) => void,
  ): Promise<Product> {
    const formData = new FormData();

    // Extract existing images before spreading data
    const existingImages = data._existingImages || [];
    
    // Product data as JSON field - include existing images in the data
    const { _existingImages, ...restData } = data as UpdateProductDto & { _existingImages?: string[] };
    const productData = {
      ...restData,
      // Include existing images in the payload variants
      variants: (restData as UpdateProductDto).variants?.map((v, idx) => ({
        ...v,
        // Existing images are passed via imagesMetadata for the corresponding color
      })) || [],
    };
    formData.append('productData', JSON.stringify(productData));

    // Image metadata + actual file blobs + existing image markers
    const imagesMetadata: Array<{
      fieldname: string;
      colorId: string;
      sortOrder: number;
      isNew: boolean;
      url?: string; // For existing images
    }> = [];
    
    // Add existing images as markers (not actual files)
    let existingIndex = 0;
    for (const [colorId, existingCount] of (() => {
      // Count existing images per color from the variants
      const counts = new Map<string, number>();
      const variants = (restData as UpdateProductDto).variants || [];
      for (const v of variants) {
        if (v.images && v.images.length > 0) {
          counts.set(String(v.colorId), (counts.get(String(v.colorId)) || 0) + v.images.length);
        }
      }
      return counts;
    })()) {
      // Add markers for existing images
      for (let i = 0; i < existingCount; i++) {
        if (existingIndex < existingImages.length) {
          imagesMetadata.push({ 
            fieldname: `existing_${existingIndex}`, 
            colorId, 
            sortOrder: i, 
            isNew: false,
            url: existingImages[existingIndex],
          });
          existingIndex++;
        }
      }
    }
    let fileIndex = 0;

    for (const [colorId, files] of imagesByColor.entries()) {
      files.forEach((file, sortOrder) => {
        const fieldname = `file_${fileIndex}`;
        formData.append(fieldname, file);
        imagesMetadata.push({ fieldname, colorId, sortOrder, isNew: true });
        fileIndex++;
      });
    }
    
    // Always send imagesMetadata (even if empty) so server knows it's a proper atomic request
    formData.append('imagesMetadata', JSON.stringify(imagesMetadata));

    onProgress?.(5);

    const apiBase =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

    return new Promise<Product>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PATCH', `${apiBase}/products/${productId}/update-with-images`, true);
      xhr.withCredentials = true;
      xhr.timeout = 180_000; // 3 min hard limit

      // Real upload progress: 5% → 85%
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = 5 + Math.round((e.loaded / e.total) * 80);
          onProgress?.(pct);
        }
      };

      xhr.onload = () => {
        onProgress?.(95);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            onProgress?.(100);
            resolve(JSON.parse(xhr.responseText) as Product);
          } catch {
            reject(new Error('Server returned invalid JSON'));
          }
        } else {
          let msg = `Update failed (HTTP ${xhr.status})`;
          try {
            const body = JSON.parse(xhr.responseText);
            msg = body.message || body.error || msg;
          } catch {
            /* ignore */
          }
          reject(new Error(msg));
        }
      };

      xhr.onerror = () =>
        reject(new Error('Network error — check your connection and try again'));
      xhr.ontimeout = () =>
        reject(new Error('Upload timed out — try with fewer or smaller images'));

      xhr.send(formData);
    });
  },
};
