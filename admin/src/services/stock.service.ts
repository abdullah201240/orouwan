/**
 * Stock service layer
 * Handles all stock-related data operations with real API integration
 */

import { apiClient } from './api';

export interface StockEntry {
  variantId: string;
  size: string;
  quantity: number;
  buyingPrice?: number;
  sellingPrice?: number;
}

export interface CreateStockDto {
  productId: string;
  entries: StockEntry[];
  notes?: string;
  receivedDate?: string;
}

export interface StockAdjustmentDto {
  movementType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  reason: string;
  reference?: string;
}

export interface StockQueryDto {
  search?: string;
  categoryId?: string;
  productId?: string;
  status?: 'in-stock' | 'low-stock' | 'out-of-stock';
  lowStock?: boolean;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StockItem {
  id: string;
  variantId: string;
  sku: string;
  stock: number;
  buyingPrice?: number;
  productId: string;
  productName: string;
  categoryName: string;
  colorName: string;
  colorHex: string;
  size: string;
  totalValue?: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  sku: string;
  movementType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  timestamp: string;
  reference?: string;
}

export interface PaginatedStockResponse {
  stockItems: StockItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedMovementsResponse {
  movements: StockMovement[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const stockService = {
  /**
   * Get all stock items with optional filtering and pagination
   */
  async getAll(query?: StockQueryDto): Promise<PaginatedStockResponse> {
    const queryParams = query ? Object.fromEntries(
      Object.entries(query).filter((entry) => entry[1] !== undefined && entry[1] !== null)
    ) as Record<string, unknown> : undefined;
    const response = await apiClient.get('/stock', queryParams);
    return response.data as PaginatedStockResponse;
  },

  /**
   * Get stock statistics
   */
  async getStats(): Promise<{
    totalItems: number;
    inStockItems: number;
    lowStockItems: number;
    outOfStockItems: number;
    totalStock: number;
    totalValue: number;
  }> {
    const response = await apiClient.get('/stock/stats');
    return response.data as {
      totalItems: number;
      inStockItems: number;
      lowStockItems: number;
      outOfStockItems: number;
      totalStock: number;
      totalValue: number;
    };
  },

  /**
   * Get low stock items
   */
  async getLowStock(query?: StockQueryDto): Promise<PaginatedStockResponse> {
    const queryParams = query ? Object.fromEntries(
      Object.entries(query).filter((entry) => entry[1] !== undefined && entry[1] !== null)
    ) as Record<string, unknown> : undefined;
    const response = await apiClient.get('/stock/low-stock', queryParams);
    return response.data as PaginatedStockResponse;
  },

  /**
   * Get single stock item by ID
   */
  async getById(id: string): Promise<StockItem> {
    const response = await apiClient.get(`/stock/${id}`);
    return response.data as StockItem;
  },

  /**
   * Add stock entry
   */
  async addStock(data: CreateStockDto): Promise<{ items: StockItem[]; total: number }> {
    const response = await apiClient.post('/stock', data);
    return response.data as { items: StockItem[]; total: number };
  },

  /**
   * Update stock item
   */
  async update(id: string, data: Partial<StockItem>): Promise<StockItem> {
    const response = await apiClient.patch(`/stock/${id}`, data);
    return response.data as StockItem;
  },

  /**
   * Adjust stock (IN/OUT/ADJUST)
   */
  async adjustStock(id: string, data: StockAdjustmentDto): Promise<StockItem> {
    const response = await apiClient.post(`/stock/${id}/adjust`, data);
    return response.data as StockItem;
  },

  /**
   * Get stock movements
   */
  async getMovements(query?: StockQueryDto): Promise<PaginatedMovementsResponse> {
    const queryParams = query ? Object.fromEntries(
      Object.entries(query).filter((entry) => entry[1] !== undefined && entry[1] !== null)
    ) as Record<string, unknown> : undefined;
    const response = await apiClient.get('/stock/movements', queryParams);
    return response.data as PaginatedMovementsResponse;
  },

  /**
   * Bulk adjust stock
   */
  async bulkAdjust(adjustments: Array<{ id: string } & StockAdjustmentDto>): Promise<Array<{
    id: string;
    success: boolean;
    data?: StockItem;
    error?: string;
  }>> {
    const response = await apiClient.post('/stock/bulk-adjust', { adjustments });
    return response.data as Array<{
      id: string;
      success: boolean;
      data?: StockItem;
      error?: string;
    }>;
  },

  /**
   * Get inventory value report
   */
  async getInventoryValue(): Promise<{
    totalValue: number;
    totalQuantity: number;
    totalItems: number;
    categoryBreakdown: Record<string, { value: number; quantity: number }>;
    averageValuePerItem: number;
    items?: Array<{
      id: string;
      sku: string;
      productName: string;
      quantity: number;
      value: number;
    }>;
  }> {
    const response = await apiClient.get('/stock/inventory-value');
    return response.data as {
      totalValue: number;
      totalQuantity: number;
      totalItems: number;
      categoryBreakdown: Record<string, { value: number; quantity: number }>;
      averageValuePerItem: number;
      items?: Array<{
        id: string;
        sku: string;
        productName: string;
        quantity: number;
        value: number;
      }>;
    };
  },
};
