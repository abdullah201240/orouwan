import { ApiProperty } from '@nestjs/swagger';

export class OrderItemResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  productId!: number;

  @ApiProperty()
  variantId!: number;

  @ApiProperty()
  productName!: string;

  @ApiProperty()
  variantName!: string;

  @ApiProperty()
  size!: string;

  @ApiProperty()
  color!: string;

  @ApiProperty()
  imageUrl?: string;

  @ApiProperty()
  quantity!: number;

  @ApiProperty()
  price!: number;

  @ApiProperty()
  totalPrice!: number;

  @ApiProperty({ required: false })
  categoryId?: number;

  @ApiProperty({ required: false })
  categoryName?: string;

  @ApiProperty({ required: false })
  sku?: string;
}

export interface ShippingAddress {
  address: string;
  apartment?: string | null;
  shippingZone?: string;
}

export class OrderResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  orderNumber!: string;

  @ApiProperty({ required: false })
  userId?: string;

  @ApiProperty({ required: false })
  sessionId?: string;

  @ApiProperty()
  customerName!: string;

  @ApiProperty()
  customerEmail!: string;

  @ApiProperty()
  customerPhone!: string;

  @ApiProperty()
  shippingAddress!: ShippingAddress;

  @ApiProperty()
  paymentMethod!: string;

  @ApiProperty()
  paymentStatus!: string;

  @ApiProperty()
  subtotal!: number;

  @ApiProperty()
  shippingCost!: number;

  @ApiProperty()
  discount!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  status!: string;

  @ApiProperty({ required: false })
  notes?: string;

  @ApiProperty({ required: false })
  trackingNumber?: string;

  @ApiProperty({ required: false })
  deliveredAt?: Date;

  @ApiProperty({ required: false })
  cancelledAt?: Date;

  @ApiProperty({ required: false })
  cancelReason?: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ required: false })
  receivedAmount?: number;

  @ApiProperty({ required: false })
  productCost?: number;

  @ApiProperty({ required: false })
  marketingCost?: number;

  @ApiProperty({ required: false })
  actualShippingCost?: number;

  @ApiProperty({ required: false })
  otherCosts?: number;

  @ApiProperty({ required: false })
  actualProfit?: number;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items!: OrderItemResponseDto[];
}

export class OrderListResponseDto {
  @ApiProperty({ type: [OrderResponseDto] })
  orders!: OrderResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;

  @ApiProperty({ required: false })
  totalReceivables?: number;

  @ApiProperty({ required: false })
  totalReceived?: number;

  @ApiProperty({ required: false })
  nextCursor?: string;
}

export class OrderStatsDto {
  @ApiProperty()
  totalOrders!: number;

  @ApiProperty()
  pendingOrders!: number;

  @ApiProperty()
  processingOrders!: number;

  @ApiProperty()
  deliveredOrders!: number;

  @ApiProperty()
  cancelledOrders!: number;

  @ApiProperty()
  totalRevenue!: number;

  @ApiProperty()
  todayOrders!: number;

  @ApiProperty()
  todayRevenue!: number;
}
