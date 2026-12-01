import { apiPost } from "@/lib/api-client";

export interface SendCouponResponse {
  success: boolean;
  message: string;
  couponCode?: string;
}

export async function sendFirstOrderCoupon(email: string): Promise<SendCouponResponse> {
  const response = await apiPost<SendCouponResponse>("/first-order-coupon/send", { email });
  return response;
}

export async function checkEligibility(email: string): Promise<{ eligible: boolean; reason?: string }> {
  const response = await apiPost<{ eligible: boolean; reason?: string }>("/first-order-coupon/check-eligibility", { email });
  return response;
}