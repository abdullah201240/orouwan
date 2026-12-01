import { apiClient } from './api';

const CUSTOMERS_ENDPOINT = '/customers/admin';

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  createdAt: string;
  updatedAt: string;
  totalOrders: number;
  lifetimeValue: number;
  lastOrderDate?: string | null;
  lastOrderStatus?: string | null;
  providers: string[];
}

export interface CustomerListResponse {
  customers: CustomerSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CustomerStats {
  totalCustomers: number;
  newThisMonth: number;
  activeCustomers: number;
  totalRevenue: number;
  averageOrderValue: number;
  totalOrdersFromCustomers: number;
}

export interface CustomerOrderItem {
  id: string;
  productName: string;
  variantName: string;
  size: string;
  color: string;
  imageUrl?: string;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  createdAt: string;
  deliveredAt?: string;
  cancelledAt?: string;
  shippingAddress: {
    address: string;
    apartment?: string;
    shippingZone?: string;
  };
  items: CustomerOrderItem[];
}

export interface CustomerAccountInfo {
  id: string;
  providerId: string;
  createdAt: string;
}

export interface CustomerSession {
  id: string;
  createdAt: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface CustomerDetail extends CustomerSummary {
  accounts: CustomerAccountInfo[];
  sessions: CustomerSession[];
  orders: CustomerOrder[];
  totalOrders: number;
  lifetimeValue: number;
  avgOrderValue: number;
  deliveredOrders: number;
  activeSessions: number;
}

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  verified?: string;
}

export const customersService = {
  async getCustomers(
    query: CustomerListQuery = {},
  ): Promise<{ data?: CustomerListResponse; error?: string }> {
    const params: Record<string, unknown> = { ...query };
    const response = await apiClient.get<CustomerListResponse>(
      CUSTOMERS_ENDPOINT,
      params,
    );
    if (response.success) {
      return { data: response.data };
    }
    return { error: response.error || 'Failed to fetch customers' };
  },

  async getCustomerStats(): Promise<{
    data?: CustomerStats;
    error?: string;
  }> {
    const response = await apiClient.get<CustomerStats>(
      `${CUSTOMERS_ENDPOINT}/stats`,
    );
    if (response.success) {
      return { data: response.data };
    }
    return { error: response.error || 'Failed to fetch customer stats' };
  },

  async getCustomerById(id: string): Promise<{
    data?: CustomerDetail;
    error?: string;
  }> {
    const response = await apiClient.get<CustomerDetail>(
      `${CUSTOMERS_ENDPOINT}/${id}`,
    );
    if (response.success) {
      return { data: response.data };
    }
    return { error: response.error || 'Failed to fetch customer' };
  },

  async getActiveCarts(): Promise<{
    data?: ActiveCart[];
    error?: string;
  }> {
    const response = await apiClient.get<ActiveCart[]>(
      `${CUSTOMERS_ENDPOINT}/carts`,
    );
    if (response.success) {
      return { data: response.data };
    }
    return { error: response.error || 'Failed to fetch active carts' };
  },

  async getActiveCheckouts(): Promise<{
    data?: CheckoutSession[];
    error?: string;
  }> {
    const response = await apiClient.get<CheckoutSession[]>(
      `${CUSTOMERS_ENDPOINT}/checkouts`,
    );
    if (response.success) {
      return { data: response.data };
    }
    return { error: response.error || 'Failed to fetch active checkouts' };
  },
};

export interface ActiveCartItem {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  variantName: string;
  size: string;
  color: string;
  imageUrl: string;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface ActiveCartCustomer {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  isRegistered: boolean;
}

export interface ActiveCart {
  sessionId: string;
  customer: ActiveCartCustomer;
  isGuest: boolean;
  itemsCount: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
  items: ActiveCartItem[];
}

export interface CheckoutCustomer {
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  apartment: string | null;
  shippingZone: string;
  paymentMethod: string;
  couponCode: string | null;
}

export interface CheckoutSession {
  sessionId: string;
  customer: CheckoutCustomer;
  isGuest: boolean;
  itemsCount: number;
  totalPrice: number;
  updatedAt: string;
  items: ActiveCartItem[];
  converted: boolean;
  orderNumber: string | null;
  orderId: string | null;
}
