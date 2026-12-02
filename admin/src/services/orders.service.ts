import { apiClient } from './api';

const ADMIN_ORDERS_ENDPOINT = '/orders/admin';
const PUBLIC_ORDERS_ENDPOINT = '/orders';

export interface ShippingAddress {
  address: string;
  apartment?: string;
  shippingZone?: string;
}

export interface OrderItemResponse {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  variantName: string;
  size: string;
  color: string;
  imageUrl?: string;
  quantity: number;
  price: number;
  totalPrice: number;
  categoryId?: number;
  categoryName?: string;
  sku?: string;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  userId?: string;
  sessionId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  paymentStatus: string;
  receivedAmount?: number;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  status: string;
  notes?: string;
  trackingNumber?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
  productCost?: number;
  marketingCost?: number;
  actualShippingCost?: number;
  otherCosts?: number;
  actualProfit?: number;
  items: OrderItemResponse[];
}

export interface OrderListResponse {
  orders: OrderResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalReceivables?: number;
  totalReceived?: number;
  nextCursor?: string | null;
}

export interface OrderStats {
  totalOrders: number;
  totalRevenue: number;
  statusBreakdown: Record<string, number>;
  recentOrders: OrderResponse[];
}

export async function getOrders(
  page = 1,
  limit = 20,
  status?: string,
  search?: string,
  paymentStatus?: string,
  paymentMethod?: string,
  excludeStatus?: string,
  cursor?: string
): Promise<{ data?: OrderListResponse; error?: { message: string } }> {
  try {
    let url = `${ADMIN_ORDERS_ENDPOINT}?page=${page}&limit=${limit}`;
    if (status) url += `&status=${status}`;
    if (excludeStatus) url += `&excludeStatus=${excludeStatus}`;
    if (cursor) url += `&cursor=${cursor}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (paymentStatus && paymentStatus !== 'all') url += `&paymentStatus=${paymentStatus}`;
    if (paymentMethod && paymentMethod !== 'all') url += `&paymentMethod=${paymentMethod}`;
    
    const response = await apiClient.get<OrderListResponse>(url);
    if (!response.success) {
      return { error: { message: response.error || 'Failed to fetch orders' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch orders',
      },
    };
  }
}

export async function getOrderById(orderId: number | string): Promise<{
  data?: OrderResponse;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.get<OrderResponse>(`${PUBLIC_ORDERS_ENDPOINT}/${orderId}`);
    if (!response.success) {
      return { error: { message: response.error || 'Failed to fetch order' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch order',
      },
    };
  }
}

export async function updateOrderStatus(
  orderId: number | string,
  status: string,
  cancelReason?: string
): Promise<{ data?: OrderResponse; error?: { message: string } }> {
  try {
    const response = await apiClient.patch<OrderResponse>(`${ADMIN_ORDERS_ENDPOINT}/${orderId}/status`, {
      status,
      cancelReason,
    });
    if (!response.success) {
      return { error: { message: response.error || 'Failed to update order status' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to update order status',
      },
    };
  }
}

export async function getOrderStats(): Promise<{
  data?: OrderStats;
  error?: { message: string };
}> {
  try {
    const response = await apiClient.get<OrderStats>(`${ADMIN_ORDERS_ENDPOINT}/stats`);
    if (!response.success) {
      return { error: { message: response.error || 'Failed to fetch order stats' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to fetch order stats',
      },
    };
  }
}

// deleteOrder removed — no DELETE endpoint exists on the server.
// To cancel an order, use updateOrderStatus(orderId, 'cancelled', reason).

export async function editOrder(
  orderId: number | string,
  data: any
): Promise<{ data?: OrderResponse; error?: { message: string } }> {
  try {
    const response = await apiClient.patch<OrderResponse>(`${ADMIN_ORDERS_ENDPOINT}/${orderId}/edit`, data);
    if (!response.success) {
      return { error: { message: response.error || 'Failed to edit order' } };
    }
    return { data: response.data };
  } catch (error) {
    return {
      error: {
        message: error instanceof Error ? error.message : 'Failed to edit order',
      },
    };
  }
}
