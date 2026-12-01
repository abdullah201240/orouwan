export interface EmailTemplate {
  subject: string;
  htmlContent: string;
  textContent?: string;
}

export interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: Array<{
    productName: string;
    variantName: string;
    size: string;
    quantity: number;
    price: number;
    imageUrl?: string;
  }>;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  paymentMethod: string;
  shippingAddress: {
    address: string;
    apartment?: string;
    shippingZone?: string;
  };
  status: string;
  trackingNumber?: string;
  createdAt: Date;
}

export interface PasswordResetEmailData {
  email: string;
  name: string;
  resetLink: string;
  expiresInSeconds: number;
}

export interface EmployeeWelcomeEmailData {
  email: string;
  name: string;
  password: string;
  loginUrl: string;
  department?: string;
  designation?: string;
}

export interface AbandonedCartEmailData {
  email: string;
  customerName: string;
  items: Array<{
    productName: string;
    imageUrl?: string;
    price: number;
    quantity: number;
  }>;
  cartTotal: number;
  cartUrl: string;
}

export interface LowStockAlertData {
  productName: string;
  variantName: string;
  currentStock: number;
  threshold: number;
  productUrl?: string;
}

export interface AdminNotificationData {
  adminEmails: string[];
  subject: string;
  content: string;
}

export enum EmailType {
  ORDER_CONFIRMATION = 'order_confirmation',
  ORDER_CONFIRMED = 'order_confirmed',
  ORDER_PROCESSING = 'order_processing',
  ORDER_SHIPPED = 'order_shipped',
  ORDER_DELIVERED = 'order_delivered',
  ORDER_CANCELLED = 'order_cancelled',
  PASSWORD_RESET = 'password_reset',
  WELCOME_EMPLOYEE = 'welcome_employee',
  ABANDONED_CART = 'abandoned_cart',
  LOW_STOCK_ALERT = 'low_stock_alert',
  ADMIN_NEW_ORDER = 'admin_new_order',
  FIRST_ORDER_COUPON = 'first_order_coupon',
  GUEST_ACCOUNT_INVITATION = 'guest_account_invitation',
}

export interface FirstOrderCouponEmailData {
  email: string;
  customerName?: string;
  couponCode: string;
  discountValue: string;
  discountType: string;
  websiteUrl: string;
  expiresInDays?: number;
}

export interface GuestAccountInvitationEmailData {
  email: string;
  customerName: string;
  registerUrl: string;
}
