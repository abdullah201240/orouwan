/**
 * Customer-related type definitions
 * Centralized types for customer management across the admin panel
 */

/** Customer status enum */
export type CustomerStatus = 'active' | 'inactive' | 'blocked';

/** Complete customer entity */
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  status: CustomerStatus;
  joinDate: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
}

/** Customer filter options for list views */
export interface CustomerFilter {
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/** Customer statistics for KPI display */
export interface CustomerStats {
  totalCustomers: number;
  activeCustomers: number;
  newCustomersThisMonth: number;
  totalRevenue: number;
  averageOrderValue: number;
}
