// Category/Collection types

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  pageTitle?: string;
  status: "draft" | "active" | "archived";
  sortOrder: number;
  subcategoryCount?: number;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface NavigationItem {
  id: string;
  name: string;
  slug: string;
  image?: string;
  subcategories: SubnavigationItem[];
}

export interface SubnavigationItem {
  id: string;
  name: string;
  slug: string;
}

export interface CreateCategoryDto {
  name: string;
  slug: string;
  description?: string;
  pageTitle?: string;
  status?: "draft" | "active" | "archived";
  sortOrder?: number;
}

export interface UpdateCategoryDto {
  name?: string;
  slug?: string;
  description?: string;
  pageTitle?: string;
  status?: "draft" | "active" | "archived";
  sortOrder?: number;
}

export interface CategoryQueryDto {
  search?: string;
  status?: "all" | "draft" | "active" | "archived";
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
