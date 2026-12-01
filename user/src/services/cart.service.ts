import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-client";

const CART_ENDPOINT = "/cart";

export interface CartItem {
  id: number;
  variantId: number;
  productId: number;
  quantity: number;
  productName: string;
  variantName: string;
  size: string;
  price: number;
  image: string;
  slug: string;
  categoryId?: number;
  categoryName?: string;
  sku?: string;
}

export interface AppliedDiscount {
  discountId: number;
  name: string;
  amount: number;
  type: string; // 'percentage', 'fixed', or 'tiered'
  value?: number; // The discount value (percentage or amount)
  code?: string;
}

export interface CartResponse {
  id: number;
  sessionId: string;
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  discount?: number;
  discountId?: number;
  appliedDiscounts?: AppliedDiscount[];
  isFirstOrderDiscountAvailable?: boolean;
  finalPrice: number;
}

export async function getCart(
  sessionId?: string,
  couponCode?: string,
  email?: string,
): Promise<CartResponse> {
  const headers: Record<string, string> = {};
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  
  const params = new URLSearchParams();
  if (couponCode) params.append("couponCode", couponCode);
  if (email) params.append("email", email);
  
  const queryString = params.toString();
  const url = queryString ? `${CART_ENDPOINT}?${queryString}` : CART_ENDPOINT;
  
  return apiGet<CartResponse>(url, { headers });
}

export async function addToCart(
  items: { variantId: number; quantity: number; size?: string }[],
  sessionId?: string,
): Promise<CartResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  return apiPost<CartResponse>(CART_ENDPOINT, { items }, { headers });
}

export async function updateCartItem(
  itemId: number,
  quantity: number,
  sessionId?: string,
): Promise<CartResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  return apiPatch<CartResponse>(
    CART_ENDPOINT,
    { items: [{ itemId, quantity }] },
    { headers },
  );
}

export async function removeCartItem(
  itemId: number,
  sessionId?: string,
): Promise<CartResponse> {
  const headers: Record<string, string> = {};
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  return apiDelete<CartResponse>(`${CART_ENDPOINT}/item/${itemId}`, {
    headers,
  });
}

export async function clearCart(sessionId?: string): Promise<void> {
  const headers: Record<string, string> = {};
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  return apiDelete<void>(CART_ENDPOINT, { headers });
}

export async function saveCheckoutSession(
  formData: Record<string, string>,
  sessionId?: string,
): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (sessionId) {
    headers["x-session-id"] = sessionId;
  }
  return apiPost<void>(`${CART_ENDPOINT}/checkout-session`, formData, { headers });
}
