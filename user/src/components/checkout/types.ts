import type { ShippingSettings } from "@/services/shipping-settings.service";

export type BuyNowItem = {
  variantId: string;
  size: string;
  productName: string;
  price: number;
  image: string;
  slug: string;
  variantName?: string;
  categoryId?: string;
  categoryName?: string;
  sku?: string;
};

export type CheckoutFormData = {
  email: string;
  fullName: string;
  phone: string;
  address: string;
  apartment: string;
  shippingZone: string;
  paymentMethod: string;
  couponCode: string;
};

export type CouponMessage = { type: "success" | "error"; text: string };

export type ShippingOption = { value: string; label: string; cost: number };

export type AppliedDiscount = {
  discountId?: number | string;
  code?: string;
  type?: string;
  value?: number;
  amount: number;
};

export type CartItem = {
  variantId: number;
  productName: string;
  price: number;
  quantity: number;
  size: string;
  image: string;
  slug: string;
  variantName?: string;
  categoryId?: string;
  categoryName?: string;
  sku?: string;
};

export type FreeShippingFlags = {
  isGlobalFreeShipping: boolean;
  isFirstOrderFreeShipping: boolean;
  isThresholdFreeShipping: boolean;
  freeShippingEligiblePrice: number;
};

export type { ShippingSettings };
