export type DiscountType = "percentage" | "fixed_amount" | "first_order" | "bogo" | "tiered" | "cart_total";

export interface Discount {
  id: string;
  name: string;
  description?: string;
  code?: string;
  type: DiscountType;
  value?: number;
  buyQuantity?: number;
  getQuantity?: number;
  tiers?: { min: number; value: number }[];
  minSpend?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  isFirstOrderOnly?: boolean;
  applyToAll: boolean;
  image?: string;
  products?: any[];
  categories?: any[];
  createdAt: string;
  updatedAt: string;
}

export interface DiscountQueryDto {
  isActive?: boolean;
  categoryId?: string;
  productId?: string;
  limit?: number;
  page?: number;
}
