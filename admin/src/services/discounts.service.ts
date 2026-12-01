import { apiClient } from "./api";

export interface Discount {
  id: string;
  name: string;
  description?: string;
  code?: string;
  image?: string;
  imageKitId?: string;
  type: "percentage" | "fixed_amount" | "bogo" | "tiered" | "cart_total" | "first_order";
  value?: number;
  valueType?: "percentage" | "fixed";
  buyQuantity?: number;
  getQuantity?: number;
  tiers?: any;
  minSpend?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  isFirstOrderOnly: boolean;
  applyToAll: boolean;
  products?: any[];
  categories?: any[];
  createdAt: string;
  updatedAt: string;
}

export const discountsService = {
  getAll: async (params?: { isActive?: boolean }) => {
    const response = await apiClient.get<Discount[]>("/discounts", { params });
    return response.data;
  },

  getOne: async (id: string) => {
    const response = await apiClient.get<Discount>(`/discounts/${id}`);
    return response.data;
  },

  create: async (data: Partial<Discount>) => {
    const response = await apiClient.post<Discount>("/discounts", data);
    return response.data;
  },

  update: async (id: string, data: Partial<Discount>) => {
    const response = await apiClient.put<Discount>(`/discounts/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete(`/discounts/${id}`);
    return response.data;
  },

  uploadImage: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.postFormData<{ url: string; path: string }>(
      `/discounts/${id}/upload-image`,
      formData,
    );
    if (response.success && response.data) return response.data;
    throw new Error(response.error || 'Failed to upload image');
  },
};
