/**
 * Product-related type definitions
 * Centralized types for product management across the admin panel
 */

/** Color variant for a product (e.g., Black, White, Navy) */
export interface ColorVariant {
  id: string;
  color: string;
  colorHex: string;
  slug: string; // Color-specific slug (e.g., 'wr-classic-tshirt-black')
  images: string[];
  defaultImageIndex: number;
  sizes: {
    size: string;
    sku: string;
  }[];
}

/** Size chart defining available sizes for a category */
export interface SizeChart {
  id: string;
  name: string;
  sizes: string[];
}

/** Description section for product content */
export interface DescriptionSection {
  id: string;
  icon: string;
  image: string;
  title: string;
  content: string;
}

/** Product form data for create/edit operations */
export interface ProductFormData {
  name: string;
  slug: string;
  category: string;
  subcategory: string;
  fabric: string;
  sizeChart: string;
  price: string;
  status: string;
  pageTitle: string;
  metaDescription: string;
  metaKeywords: string;
}

/** Product filter options for list views */
export interface ProductFilter {
  search?: string;
  status?: string;
  category?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/** Complete product entity */
export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  subcategory: string;
  fabric: string;
  price: number;
  status: 'active' | 'draft' | 'archived';
  variants: ColorVariant[];
  createdAt: string;
  updatedAt: string;
}
