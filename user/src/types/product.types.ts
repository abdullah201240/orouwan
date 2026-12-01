// Product types

export interface ProductImage {
  id: string;
  imageUrl: string;
  imageKitId?: string;
  sortOrder: number | null;
  isDefault: boolean;
}

export interface Inventory {
  id: string;
  size: string;
  sku?: string;
  barcode?: string;
  stock: number;
  buyingPrice?: number;
}

export interface ProductVariant {
  id: string;
  colorId: string;
  slug: string;
  color?: {
    id: string;
    name: string;
    hexCode: string;
  };
  images: ProductImage[];
  inventory: Inventory[];
  defaultImageIndex?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    shippingDetails?: string;
  };
  fabricId?: string;
  fabric?: {
    id: string;
    name: string;
    slug: string;
  };
  sizeChartId?: string;
  sizeChart?: {
    id: string;
    name: string;
    slug: string;
  };
  status: "draft" | "active" | "archived";
  isFeatured?: boolean;
  variants: ProductVariant[];
  totalStock?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  name: string;
  slug: string;
  description?: string;
  price: number;
  categoryId: string;
  fabricId?: string;
  sizeChartId?: string;
  variants: {
    colorId: string;
    inventory: {
      size: string;
      stock: number;
      barcode?: string;
      buyingPrice?: number;
    }[];
    images?: {
      imageUrl: string;
      sortOrder?: number;
      isDefault?: boolean;
    }[];
  }[];
}

export interface UpdateProductDto {
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  categoryId?: string;
  fabricId?: string;
  sizeChartId?: string;
  status?: "draft" | "active" | "archived";
  variants?: {
    colorId: string;
    inventory: {
      size: string;
      stock: number;
      barcode?: string;
      buyingPrice?: number;
    }[];
    images?: {
      imageUrl: string;
      sortOrder?: number;
      isDefault?: boolean;
    }[];
  }[];
}

export interface ProductQueryDto {
  search?: string;
  status?: "all" | "draft" | "active" | "archived";
  categoryId?: string;
  fabricId?: string;
  isFeatured?: boolean | string;
  // Offset pagination (admin)
  page?: number;
  limit?: number;
  // Cursor pagination (user-facing)
  cursor?: string;
  take?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
