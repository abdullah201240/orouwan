/**
 * Database Models - Employee Management
 */

export type EmployeeStatus = 'active' | 'inactive' | 'resigned';

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: EmployeeStatus;
  image?: string;
  joinDate?: string;
  mustChangePassword: boolean;
  salary?: number;
  address?: string;
  emergencyContact?: string;
  department?: Department;
  designation?: Designation;
  createdAt: string;
  updatedAt?: string;
}

export type DepartmentStatus = 'active' | 'inactive';

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: DepartmentStatus;
  _count?: {
    employees: number;
    designations: number;
  };
  createdAt: string;
  updatedAt?: string;
}

export type DesignationStatus = 'active' | 'inactive';

export interface Designation {
  id: string;
  title: string;
  code: string;
  level: string;
  description?: string;
  minSalary?: number;
  maxSalary?: number;
  status: DesignationStatus;
  departmentId: string;
  department?: Department;
  _count?: {
    employees: number;
  };
  createdAt: string;
  updatedAt?: string;
}

export type CategoryStatus = 'active' | 'draft' | 'inactive';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  pageTitle?: string;
  image?: string;
  imageKitId?: string;
  status: CategoryStatus;
  sortOrder: number;
  shippingDetails?: string;
  subcategoryCount?: number;
  subcategories?: { id: string; name: string; slug: string }[];
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    status: CategoryStatus;
  };
  description?: string;
  pageTitle?: string;
  image?: string;
  imageKitId?: string;
  status: CategoryStatus;
  sortOrder: number;
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Color {
  id: string;
  name: string;
  slug: string;
  hexCode: string;
  description?: string;
  status: CategoryStatus;
  sortOrder: number;
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SizeMeasurement {
  size: string;
  [key: string]: string | number | undefined | { cm?: string | number; inch?: string | number };
}

export interface SizeChart {
  id: string;
  name: string;
  slug: string;
  description?: string;
  unit: 'cm' | 'inch' | 'both';
  sizes: SizeMeasurement[];
  measurements: string[];
  fitGuideImage?: string;
  fitGuideImageKitId?: string;
  categoryId?: string;
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  status: CategoryStatus;
  sortOrder: number;
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Fabric {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  status: CategoryStatus;
  sortOrder: number;
  deletedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Product Management Models
 */

export type ProductStatus = 'draft' | 'active' | 'archived';

export interface ProductImage {
  id: string;
  variantId: string;
  imageUrl: string;
  imageKitId?: string;
  sortOrder: number;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  variantId: string;
  size: string;
  sku: string;
  barcode?: string;
  stock: number;
  buyingPrice?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  colorId: string;
  color?: {
    id: string;
    name: string;
    slug: string;
    hexCode: string;
  };
  slug: string;
  defaultImageIndex: number;
  images: Array<{
    id: string;
    imageUrl: string;
    sortOrder: number;
  }>;
  inventory: InventoryItem[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string;
  longDescription?: string;
  description?: string; // Deprecated - use shortDescription and longDescription
  price: number;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  subcategory?: string;
  fabricId?: string;
  fabric?: {
    id: string;
    name: string;
    slug: string;
  };
  sizeChartId?: string;
  sizeChart?: SizeChart;
  status: ProductStatus;
  pageTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  sortOrder: number;
  variants: ProductVariant[];
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductStats {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  archivedProducts: number;
  totalStock: number;
}

/**
 * DTOs for API Requests
 */

export interface CreateVariantDto {
  colorId: string;
  slug?: string;
  defaultImageIndex?: number;
  images?: string[];
  inventory: CreateInventoryDto[];
}

export interface CreateInventoryDto {
  size: string;
  sku?: string;
  barcode?: string;
  stock?: number;
  buyingPrice?: number;
}

export interface CreateProductDto {
  name: string;
  slug?: string;
  shortDescription?: string;
  longDescription?: string;
  description?: string; // Deprecated
  price: number;
  categoryId: string;
  subcategory?: string;
  fabricId?: string;
  sizeChartId?: string;
  status?: 'draft' | 'active' | 'archived';
  pageTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  sortOrder?: number;
  variants: CreateVariantDto[];
}

export interface UpdateProductDto {
  name?: string;
  slug?: string;
  shortDescription?: string;
  longDescription?: string;
  description?: string; // Deprecated
  price?: number;
  categoryId?: string;
  subcategory?: string;
  fabricId?: string;
  sizeChartId?: string;
  status?: 'draft' | 'active' | 'archived';
  pageTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  sortOrder?: number;
  variants?: CreateVariantDto[];
}

/**
 * Banner Management Models
 */

export type BannerStatus = 'active' | 'inactive' | 'scheduled';
export type BannerType = 'hero' | 'top';

export interface Banner {
  id: string;
  type: BannerType;
  title: string;
  subtitle: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
  status: BannerStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBannerDto {
  type?: BannerType;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
  status?: BannerStatus;
  sortOrder?: number;
}

export interface UpdateBannerDto {
  type?: BannerType;
  title?: string;
  subtitle?: string;
  description?: string;
  image?: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
  status?: BannerStatus;
  sortOrder?: number;
}

export interface BannerQueryDto {
  search?: string;
  type?: BannerType;
  status?: BannerStatus;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Popup Model
 */

export interface Popup {
  id: string;
  title: string;
  description?: string;
  image?: string;
  imageKitId?: string;
  link?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PopupQueryDto {
  enabled?: boolean;
  page?: number;
  limit?: number;
}