import { apiPost, apiGet } from "@/lib/api-client";

const ORDERS_ENDPOINT = "/orders";

export interface ShippingAddress {
  address: string;
  apartment?: string;
  shippingZone?: string;
}

export interface OrderItem {
  variantId: number;
  quantity: number;
  size: string;
}

export interface CreateOrderRequest {
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod: "cod" | "online";
  couponCode?: string;
  notes?: string;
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
  items: OrderItemResponse[];
}

export interface OrderListResponse {
  orders: OrderResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function createOrder(
  data: CreateOrderRequest,
  sessionId?: string,
): Promise<{ data?: OrderResponse; error?: { message: string } }> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (sessionId) {
      headers["x-session-id"] = sessionId;
    }
    const response = await apiPost<OrderResponse>(ORDERS_ENDPOINT, data, {
      headers,
    });
    return { data: response };
  } catch (error: unknown) {
    return {
      error: {
        message: (error as Error).message || "Failed to create order",
      },
    };
  }
}

export async function getOrderById(
  orderId: string,
  sessionId?: string,
): Promise<{ data?: OrderResponse; error?: { message: string } }> {
  try {
    const headers: Record<string, string> = {};
    if (sessionId) {
      headers["x-session-id"] = sessionId;
    }
    const response = await apiGet<OrderResponse>(
      `${ORDERS_ENDPOINT}/${orderId}`,
      { headers },
    );
    return { data: response };
  } catch (error: unknown) {
    return {
      error: {
        message: (error as Error).message || "Failed to fetch order",
      },
    };
  }
}

export async function getGuestOrders(
  sessionId: string,
  page = 1,
  limit = 20,
): Promise<{ data?: OrderListResponse; error?: { message: string } }> {
  try {
    const response = await apiGet<OrderListResponse>(
      `${ORDERS_ENDPOINT}/guest/${sessionId}?page=${page}&limit=${limit}`,
    );
    return { data: response };
  } catch (error: unknown) {
    return {
      error: {
        message: (error as Error).message || "Failed to fetch orders",
      },
    };
  }
}

export async function getUserOrders(
  page = 1,
  limit = 20,
): Promise<{ data?: OrderListResponse; error?: { message: string } }> {
  try {
    const response = await apiGet<OrderListResponse>(
      `${ORDERS_ENDPOINT}/user?page=${page}&limit=${limit}`,
    );
    return { data: response };
  } catch (error: unknown) {
    return {
      error: {
        message: (error as Error).message || "Failed to fetch orders",
      },
    };
  }
}
