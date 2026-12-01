/**
 * Centralized constants for the admin panel
 * These should be fetched from API at runtime
 * DO NOT add hardcoded data here
 */

import type { SizeChart } from '@/types/product.types';

// Empty arrays - these should be fetched from API
export const CATEGORIES: { id: string; name: string; subcategories: string[] }[] = [];

export const FABRICS: { id: string; name: string; composition: string }[] = [];

export const COLORS_LIST: { id: string; name: string; hex: string }[] = [];

export const SIZE_CHARTS_BY_CATEGORY: Record<string, SizeChart[]> = {};

// Order Status Options - can stay as they are system constants
export const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', color: 'yellow' },
  { value: 'processing', label: 'Processing', color: 'blue' },
  { value: 'shipped', label: 'Shipped', color: 'purple' },
  { value: 'delivered', label: 'Delivered', color: 'green' },
  { value: 'cancelled', label: 'Cancelled', color: 'red' },
];

// Payment Status Options - system constants
export const PAYMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', color: 'yellow' },
  { value: 'paid', label: 'Paid', color: 'green' },
  { value: 'failed', label: 'Failed', color: 'red' },
  { value: 'refunded', label: 'Refunded', color: 'gray' },
];

// Payment Methods - system constants
export const PAYMENT_METHODS = [
  { value: 'cod', label: 'Cash on Delivery' },
  { value: 'bkash', label: 'bKash' },
  { value: 'nagad', label: 'Nagad' },
  { value: 'rocket', label: 'Rocket' },
  { value: 'card', label: 'Credit/Debit Card' },
];

// Customer Status Options - system constants
export const CUSTOMER_STATUS_OPTIONS = [
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'inactive', label: 'Inactive', color: 'gray' },
  { value: 'blocked', label: 'Blocked', color: 'red' },
];

// Courier Services - should be fetched from API
export const COURIER_SERVICES: { id: string; name: string }[] = [];

// Product Status Options - system constants
export const PRODUCT_STATUS_OPTIONS = [
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'draft', label: 'Draft', color: 'gray' },
  { value: 'archived', label: 'Archived', color: 'red' },
];

// Pagination defaults
export const PAGINATION_DEFAULTS = {
  currentPage: 1,
  itemsPerPage: 10,
  itemsPerPageOptions: [10, 20, 50, 100],
};

// Currency formatting
export const CURRENCY_LOCALE = 'en-BD';
export const CURRENCY_SYMBOL = '৳';

// Date formats
export const DATE_FORMATS = {
  display: 'MMM dd, yyyy',
  input: 'yyyy-MM-dd',
  dateTime: 'MMM dd, yyyy HH:mm',
};

// Helper function to load categories from API
export const loadCategoriesFromAPI = async () => {
  try {
    const { categoriesService } = await import('@/services/categories.service');
    const result = await categoriesService.getCategories({ limit: 100 });
    return result.data || [];
  } catch {
    return [];
  }
};

// Helper function to load colors from API
export const loadColorsFromAPI = async () => {
  try {
    const { colorsService } = await import('@/services/colors.service');
    const result = await colorsService.getColors({ limit: 100 });
    return result.data || [];
  } catch {
    return [];
  }
};

// Helper function to load fabrics from API
export const loadFabricsFromAPI = async () => {
  try {
    const { fabricsService } = await import('@/services/fabrics.service');
    const result = await fabricsService.getFabrics({ limit: 100 });
    return result.data || [];
  } catch {
    return [];
  }
};

// Helper function to load size charts from API
export const loadSizeChartsFromAPI = async () => {
  try {
    const { sizeChartsService } = await import('@/services/size-charts.service');
    const result = await sizeChartsService.getSizeCharts({ limit: 100 });
    return result.data || [];
  } catch {
    return [];
  }
};
