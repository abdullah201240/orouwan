/**
 * Common type definitions
 * Shared types used across multiple modules
 */

/** Pagination state and controls */
export interface PaginationState {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

/** Sort configuration */
export interface SortConfig<T = string> {
  key: keyof T | string;
  order: 'asc' | 'desc';
}

/** Generic filter state */
export interface FilterState {
  [key: string]: string | undefined;
}

/** Status badge props */
export interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'payment' | 'customer' | 'product' | 'default';
  className?: string;
}

/** Table column definition */
export interface Column<T> {
  key: keyof T | string;
  header: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
  className?: string;
  cellClassName?: string;
  hidden?: boolean;
}

/** API response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/** Paginated API response */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

/** Breadcrumb item for page headers */
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** Confirmation dialog props */
export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  variant?: 'default' | 'destructive';
}
