import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order.dto';
import { EditOrderDto, EditOrderItemDto } from './dto/edit-order.dto';
import {
  OrderResponseDto,
  OrderListResponseDto,
  OrderStatsDto,
  ShippingAddress,
} from './dto/order-response.dto';
import { DiscountsService } from '../discounts/discounts.service';
import { ShippingSettingsService } from '../shipping-settings/shipping-settings.service';
import { EmailType } from '../email/email.interface';
import { NotificationsService } from '../notifications/notifications.service';
import { FacebookCapiService } from '../facebook-capi/facebook-capi.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';

import {
  Prisma,
  OrderStatus,
  PaymentMethod,
} from '../../../generated/prisma/client';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly discounts: DiscountsService,
    private readonly shippingSettings: ShippingSettingsService,
    @InjectQueue('email-queue') private readonly emailQueue: Queue,
    private readonly notifications: NotificationsService,
    private readonly facebookCapi: FacebookCapiService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  private async generateOrderNumber(): Promise<string> {
    let serial = 1;
    try {
      serial = await this.redis.incr('orders:serial_counter');
      if (serial === 1) {
        // Sync with database if counter is new
        const dbCount = await this.prisma.order.count();
        serial = dbCount + 1;
        await this.redis.set('orders:serial_counter', serial.toString());
      }
    } catch {
      try {
        const dbCount = await this.prisma.order.count();
        serial = dbCount + 1;
      } catch {
        // Fallback
        serial = Math.floor(Math.random() * 90000 + 10000);
      }
    }

    return `ORUWAN-${10000 + serial}`;
  }

  private async mapOrderToResponse(
    order: Prisma.OrderGetPayload<{ include: { items: true } }>,
    options?: { includeCosting?: boolean },
  ): Promise<OrderResponseDto> {
    const includeCosting = options?.includeCosting === true;
    const orderData = order as unknown as {
      id: number;
      orderNumber: string;
      userId: string | null;
      sessionId: string | null;
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      shippingAddress: unknown;
      paymentMethod: string;
      paymentStatus: string;
      subtotal: number | string;
      shippingCost: number | string;
      discount: number | string;
      total: number | string;
      receivedAmount: number | string;
      status: string;
      notes: string | null;
      trackingNumber: string | null;
      deliveredAt: Date | null;
      cancelledAt: Date | null;
      cancelReason: string | null;
      createdAt: Date;
      updatedAt: Date;
      items: Array<{
        id: number;
        productId: number;
        variantId: number;
        productName: string;
        variantName: string;
        size: string;
        color: string;
        imageUrl: string | null;
        quantity: number;
        price: number | string;
        totalPrice: number | string;
      }>;
    };

    // Fetch product category info for each order item
    const productIds = Array.from(
      new Set(orderData.items.map((item) => item.productId).filter(Boolean)),
    );
    const products =
      productIds.length > 0
        ? await this.prisma.product.findMany({
            where: { id: { in: productIds } },
            include: { category: true },
          })
        : [];
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Fetch inventory items to resolve SKUs for variants
    const variantIds = Array.from(
      new Set(orderData.items.map((item) => item.variantId).filter(Boolean)),
    );
    const inventoryItems =
      variantIds.length > 0
        ? await this.prisma.inventoryItem.findMany({
            where: { variantId: { in: variantIds } },
          })
        : [];
    const inventoryMap = new Map(
      inventoryItems.map((inv) => [`${inv.variantId}_${inv.size}`, inv.sku]),
    );

    const receivedAmount = Number(orderData.receivedAmount || 0);
    let costingFields:
      | {
          productCost: number;
          marketingCost: number;
          actualShippingCost: number;
          otherCosts: number;
          actualProfit: number;
        }
      | undefined;

    if (includeCosting) {
      const costing = await this.prisma.orderCosting.findUnique({
        where: { orderId: order.id },
      });

      const productCost = costing ? Number(costing.productCost) : 0;
      const marketingCost = costing ? Number(costing.marketingCost) : 0;
      const actualShippingCost = costing
        ? Number(costing.actualShippingCost)
        : 0;
      const otherCosts = costing ? Number(costing.otherCosts) : 0;
      const actualProfit =
        receivedAmount -
        (productCost + marketingCost + actualShippingCost + otherCosts);

      costingFields = {
        productCost,
        marketingCost,
        actualShippingCost,
        otherCosts,
        actualProfit,
      };
    }

    return {
      id: orderData.id,
      orderNumber: orderData.orderNumber,
      userId: orderData.userId || undefined,
      sessionId: orderData.sessionId || undefined,
      customerName: orderData.customerName,
      customerEmail: orderData.customerEmail,
      customerPhone: orderData.customerPhone,
      shippingAddress: orderData.shippingAddress as ShippingAddress,
      paymentMethod: orderData.paymentMethod,
      paymentStatus: orderData.paymentStatus,
      subtotal: Number(orderData.subtotal),
      shippingCost: Number(orderData.shippingCost),
      discount: Number(orderData.discount),
      total: Number(orderData.total),
      receivedAmount,
      status: orderData.status,
      notes: orderData.notes || undefined,
      trackingNumber: orderData.trackingNumber || undefined,
      deliveredAt: orderData.deliveredAt || undefined,
      cancelledAt: orderData.cancelledAt || undefined,
      cancelReason: orderData.cancelReason || undefined,
      createdAt: orderData.createdAt,
      updatedAt: orderData.updatedAt,
      ...(costingFields ?? {}),
      items: orderData.items.map((item) => {
        const prod = productMap.get(item.productId);
        return {
          id: item.id,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          variantName: item.variantName,
          size: item.size,
          color: item.color,
          imageUrl: item.imageUrl || undefined,
          quantity: item.quantity,
          price: Number(item.price),
          totalPrice: Number(item.totalPrice),
          categoryId: prod?.categoryId || undefined,
          categoryName: prod?.category?.name || undefined,
          sku: inventoryMap.get(`${item.variantId}_${item.size}`) || undefined,
        };
      }),
    };
  }

  private async mapOrdersToResponse(
    orders: Prisma.OrderGetPayload<{ include: { items: true } }>[],
    options?: { includeCosting?: boolean },
  ): Promise<OrderResponseDto[]> {
    if (orders.length === 0) return [];
    const includeCosting = options?.includeCosting === true;

    const productIdsSet = new Set<number>();
    const variantIdsSet = new Set<number>();

    for (const order of orders) {
      for (const item of order.items) {
        if (item.productId) productIdsSet.add(item.productId);
        if (item.variantId) variantIdsSet.add(item.variantId);
      }
    }

    const productIds = Array.from(productIdsSet);
    const variantIds = Array.from(variantIdsSet);
    const orderIds = orders.map((o) => o.id);

    const [products, inventoryItems, costings] = await Promise.all([
      productIds.length > 0
        ? this.prisma.product.findMany({
            where: { id: { in: productIds } },
            include: { category: true },
          })
        : [],
      variantIds.length > 0
        ? this.prisma.inventoryItem.findMany({
            where: { variantId: { in: variantIds } },
          })
        : [],
      includeCosting && orderIds.length > 0
        ? this.prisma.orderCosting.findMany({
            where: { orderId: { in: orderIds } },
          })
        : [],
    ]);

    const productMap = new Map(products.map((p) => [p.id, p]));
    const inventoryMap = new Map(
      inventoryItems.map((inv) => [`${inv.variantId}_${inv.size}`, inv.sku]),
    );
    const costingMap = new Map(costings.map((c) => [c.orderId, c]));

    return orders.map((order) => {
      const orderData = order as unknown as {
        id: number;
        orderNumber: string;
        userId: string | null;
        sessionId: string | null;
        customerName: string;
        customerEmail: string;
        customerPhone: string;
        shippingAddress: unknown;
        paymentMethod: string;
        paymentStatus: string;
        subtotal: number | string;
        shippingCost: number | string;
        discount: number | string;
        total: number | string;
        receivedAmount: number | string;
        status: string;
        notes: string | null;
        trackingNumber: string | null;
        deliveredAt: Date | null;
        cancelledAt: Date | null;
        cancelReason: string | null;
        createdAt: Date;
        updatedAt: Date;
        items: Array<{
          id: number;
          productId: number;
          variantId: number;
          productName: string;
          variantName: string;
          size: string;
          color: string;
          imageUrl: string | null;
          quantity: number;
          price: number | string;
          totalPrice: number | string;
        }>;
      };

      const receivedAmount = Number(orderData.receivedAmount || 0);
      let costingFields:
        | {
            productCost: number;
            marketingCost: number;
            actualShippingCost: number;
            otherCosts: number;
            actualProfit: number;
          }
        | undefined;

      if (includeCosting) {
        const costing = costingMap.get(orderData.id);
        const productCost = costing ? Number(costing.productCost) : 0;
        const marketingCost = costing ? Number(costing.marketingCost) : 0;
        const actualShippingCost = costing
          ? Number(costing.actualShippingCost)
          : 0;
        const otherCosts = costing ? Number(costing.otherCosts) : 0;
        const actualProfit =
          receivedAmount -
          (productCost + marketingCost + actualShippingCost + otherCosts);
        costingFields = {
          productCost,
          marketingCost,
          actualShippingCost,
          otherCosts,
          actualProfit,
        };
      }

      return {
        id: orderData.id,
        orderNumber: orderData.orderNumber,
        userId: orderData.userId || undefined,
        sessionId: orderData.sessionId || undefined,
        customerName: orderData.customerName,
        customerEmail: orderData.customerEmail,
        customerPhone: orderData.customerPhone,
        shippingAddress: orderData.shippingAddress as ShippingAddress,
        paymentMethod: orderData.paymentMethod,
        paymentStatus: orderData.paymentStatus,
        subtotal: Number(orderData.subtotal),
        shippingCost: Number(orderData.shippingCost),
        discount: Number(orderData.discount),
        total: Number(orderData.total),
        receivedAmount,
        status: orderData.status,
        notes: orderData.notes || undefined,
        trackingNumber: orderData.trackingNumber || undefined,
        deliveredAt: orderData.deliveredAt || undefined,
        cancelledAt: orderData.cancelledAt || undefined,
        cancelReason: orderData.cancelReason || undefined,
        createdAt: orderData.createdAt,
        updatedAt: orderData.updatedAt,
        ...(costingFields ?? {}),
        items: orderData.items.map((item) => {
          const prod = productMap.get(item.productId);
          return {
            id: item.id,
            productId: item.productId,
            variantId: item.variantId,
            productName: item.productName,
            variantName: item.variantName,
            size: item.size,
            color: item.color,
            imageUrl: item.imageUrl || undefined,
            quantity: item.quantity,
            price: Number(item.price),
            totalPrice: Number(item.totalPrice),
            categoryId: prod?.categoryId || undefined,
            categoryName: prod?.category?.name || undefined,
            sku:
              inventoryMap.get(`${item.variantId}_${item.size}`) || undefined,
          };
        }),
      };
    });
  }

  async createOrder(
    dto: CreateOrderDto,
    sessionId?: string,
    userId?: string,
    clientIp?: string,
    userAgent?: string,
  ): Promise<OrderResponseDto> {
    // Validate if the userId exists in the database to avoid foreign key violations (e.g. stale sessions)
    let validatedUserId = userId;
    if (validatedUserId) {
      const userExists = await this.prisma.user.findUnique({
        where: { id: validatedUserId },
        select: { id: true },
      });
      if (!userExists) {
        validatedUserId = undefined;
      }
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Order items cannot be empty');
    }

    // ── Idempotency check: atomic Redis lock prevents duplicate orders from retries/double-clicks ──
    const idempotencyRedisKey = dto.idempotencyKey
      ? `order:idempotency:${dto.idempotencyKey}`
      : null;
    let acquiredIdempotencyLock = false;

    if (idempotencyRedisKey) {
      acquiredIdempotencyLock = await this.redis.setIfNotExists(
        idempotencyRedisKey,
        'pending',
        60,
      );

      if (!acquiredIdempotencyLock) {
        const idempotencyRecord = await this.redis.get(idempotencyRedisKey);
        if (idempotencyRecord && idempotencyRecord !== 'pending') {
          const existingOrderId = parseInt(idempotencyRecord, 10);
          if (!Number.isNaN(existingOrderId)) {
            const existingOrder = await this.prisma.order.findUnique({
              where: { id: existingOrderId },
              include: { items: true },
            });
            if (existingOrder) {
              return this.mapOrderToResponse(existingOrder);
            }
          }
          // Stale key (order was deleted) — clear and re-acquire lock
          await this.redis.del(idempotencyRedisKey);
          acquiredIdempotencyLock = await this.redis.setIfNotExists(
            idempotencyRedisKey,
            'pending',
            60,
          );
          if (!acquiredIdempotencyLock) {
            throw new BadRequestException(
              'Order is already being processed. Please wait a moment.',
            );
          }
        } else if (idempotencyRecord === 'pending') {
          throw new BadRequestException(
            'Order is already being processed. Please wait a moment.',
          );
        } else {
          // Key expired between setIfNotExists and get — retry once
          acquiredIdempotencyLock = await this.redis.setIfNotExists(
            idempotencyRedisKey,
            'pending',
            60,
          );
          if (!acquiredIdempotencyLock) {
            throw new BadRequestException(
              'Order is already being processed. Please wait a moment.',
            );
          }
        }
      }
    }

    // Validate items and calculate totals
    let subtotal = 0;
    const lowStockAlerts: Array<{
      name: string;
      sku: string;
      size: string;
      stock: number;
    }> = [];
    const orderItems: Array<{
      productId: number;
      variantId: number;
      productName: string;
      variantName: string;
      size: string;
      color: string;
      imageUrl: string;
      quantity: number;
      price: number;
      totalPrice: number;
    }> = [];

    let order: Prisma.OrderGetPayload<{ include: { items: true } }>;

    try {
      const variantIds = dto.items.map((item) => item.variantId);
      const variants = await this.prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: { include: { category: true } },
          color: true,
          inventory: true,
          images: { where: { sortOrder: 0 }, take: 1 },
        },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      for (const item of dto.items) {
        const variant = variantMap.get(item.variantId);

        if (!variant || !variant.product) {
          throw new NotFoundException(`Variant ${item.variantId} not found`);
        }

        if (
          (variant.product.status !== undefined &&
            variant.product.status !== 'active') ||
          variant.product.deletedAt != null ||
          variant.product.category?.deletedAt != null
        ) {
          throw new BadRequestException(
            `Product variant ${item.variantId} is unavailable`,
          );
        }

        // Check stock availability
        const inventoryItem = variant.inventory.find(
          (inv) => inv.size === item.size,
        );
        if (!inventoryItem || inventoryItem.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${variant.product.name} - Size ${item.size}`,
          );
        }

        const price = Number(variant.product.price);
        const totalPrice = price * item.quantity;
        subtotal += totalPrice;

        orderItems.push({
          productId: variant.productId,
          variantId: item.variantId,
          productName: variant.product.name,
          variantName: variant.color?.name || '',
          size: item.size,
          color: variant.color?.name || '',
          imageUrl: variant.images[0]?.imageUrl || '',
          quantity: item.quantity,
          price,
          totalPrice,
        });
      }

      // Calculate discount first
      const discountResult = await this.discounts.calculateDiscounts(
        orderItems.map((item) => ({
          productId: item.productId,
          categoryId: variantMap.get(item.variantId)?.product.categoryId || 0,
          quantity: item.quantity,
          price: item.price,
        })),
        dto.couponCode,
        dto.customerEmail,
        validatedUserId,
        dto.customerPhone || undefined,
      );

      const discountAmount = discountResult.totalDiscount;
      const finalPrice = Math.max(0, subtotal - discountAmount);

      // Calculate shipping cost based on zone and final price (after discounts)
      const shippingZone = dto.shippingAddress.shippingZone || 'dhaka';
      const shippingCost = await this.shippingSettings.calculateShippingCost(
        shippingZone,
        finalPrice,
        dto.customerEmail,
        validatedUserId,
        undefined,
        dto.customerPhone || undefined,
      );

      const total = Math.max(0, finalPrice + shippingCost);

      // Generate order number
      const orderNumber = await this.generateOrderNumber();

      // Create order, deduct stock, update applied discounts, and clear carts in a single transaction
      order = await this.prisma.$transaction(async (tx) => {
        const createdOrder = await tx.order.create({
          data: {
            orderNumber,
            userId: validatedUserId || null,
            sessionId: validatedUserId ? null : sessionId,
            customerName: dto.customerName,
            customerEmail: dto.customerEmail || '',
            customerPhone: dto.customerPhone,
            shippingAddress: {
              address: dto.shippingAddress.address,
              apartment: dto.shippingAddress.apartment || null,
              shippingZone: dto.shippingAddress.shippingZone || 'dhaka',
            },
            paymentMethod: dto.paymentMethod,
            subtotal,
            shippingCost,
            discount: discountAmount,
            discountId: discountResult.appliedDiscounts[0]?.discountId || null,
            total,
            notes: dto.notes,
            items: {
              create: orderItems,
            },
          },
          include: {
            items: true,
          },
        });

        // Atomically enforce usageLimit and increment usedCount for applied discounts
        for (const applied of discountResult.appliedDiscounts) {
          const usageLimitRef =
            tx.discount.fields?.usageLimit ??
            this.prisma.discount.fields.usageLimit;
          const updatedDiscount = await tx.discount.updateMany({
            where: {
              id: applied.discountId,
              OR: [
                { usageLimit: null },
                { usedCount: { lt: usageLimitRef } },
              ],
            },
            data: { usedCount: { increment: 1 } },
          });

          if (updatedDiscount.count === 0) {
            throw new BadRequestException('Coupon code usage limit reached');
          }
        }

        // Clear cart items
        const sessionIdsToClear = new Set<string>();
        if (validatedUserId) sessionIdsToClear.add(validatedUserId);
        if (sessionId) sessionIdsToClear.add(sessionId);

        if (sessionIdsToClear.size > 0) {
          await tx.cartItem.updateMany({
            where: {
              sessionId: { in: Array.from(sessionIdsToClear) },
              deletedAt: null,
            },
            data: { deletedAt: new Date() },
          });
        }

        // Deduct stock immediately at order creation to prevent overselling
        for (const item of orderItems) {
          const inventoryItem = await tx.inventoryItem.findFirst({
            where: {
              variantId: item.variantId,
              size: item.size,
            },
          });

          if (!inventoryItem) {
            throw new BadRequestException(
              `Inventory not found for ${item.productName} - Size ${item.size}`,
            );
          }

          // Perform relative decrement update immediately. This locks the row and returns the updated state.
          const updatedInventoryItem = await tx.inventoryItem.update({
            where: { id: inventoryItem.id },
            data: { stock: { decrement: item.quantity } },
          });

          const newQuantity = updatedInventoryItem.stock;
          const actualPreviousQuantity = newQuantity + item.quantity;

          if (newQuantity < 0) {
            throw new BadRequestException(
              `Insufficient stock for ${item.productName} - Size ${item.size} (available: ${actualPreviousQuantity})`,
            );
          }

          if (newQuantity <= 10 && actualPreviousQuantity > 10) {
            lowStockAlerts.push({
              name: item.productName,
              sku: inventoryItem.sku,
              size: item.size,
              stock: newQuantity,
            });
          }

          await tx.stockMovement.create({
            data: {
              stockId: inventoryItem.id,
              movementType: 'OUT',
              quantity: item.quantity,
              previousQuantity: actualPreviousQuantity,
              newQuantity,
              reason: `Order created: ${orderNumber}`,
              userId: validatedUserId || 'guest',
            },
          });
        }

        return createdOrder;
      });

      // Order is committed in DB — do not delete idempotency key on any subsequent error
      acquiredIdempotencyLock = false;

      // Store idempotency key → orderId mapping (TTL: 1 hour)
      if (idempotencyRedisKey) {
        try {
          await this.redis.set(idempotencyRedisKey, String(order.id), 3600);
        } catch (redisErr) {
          this.logger.warn(
            `Failed to persist completed idempotency key ${idempotencyRedisKey} for order ${order.id}: ${redisErr instanceof Error ? redisErr.message : String(redisErr)}`,
          );
        }
      }
    } catch (error) {
      if (acquiredIdempotencyLock && idempotencyRedisKey) {
        try {
          await this.redis.del(idempotencyRedisKey);
        } catch {
          // Ignore Redis cleanup failure so original error propagates
        }
      }
      throw error;
    }

    // Clear Redis caches outside transaction
    const sessionIdsToClear = new Set<string>();
    if (validatedUserId) sessionIdsToClear.add(validatedUserId);
    if (sessionId) sessionIdsToClear.add(sessionId);
    for (const sid of sessionIdsToClear) {
      await this.redis.del(`cart:${sid}`);
    }

    // Invalidate coupon cache to update usedCount immediately
    if (dto.couponCode) {
      const normalizedCode = dto.couponCode.trim().toUpperCase();
      await this.redis.del(`discounts:coupon:${normalizedCode}`);
    }

    // Invalidate stock & product listing caches (non-blocking)
    try {
      await this.cacheInvalidation.invalidateStockCache();
    } catch (cacheErr) {
      this.logger.warn(
        `Failed to invalidate stock cache after order creation: ${cacheErr instanceof Error ? cacheErr.message : String(cacheErr)}`,
      );
    }

    // ✅ ADD ORDER CONFIRMATION EMAIL TO QUEUE (Non-blocking)
    if (order.customerEmail && order.customerEmail.trim() !== '' && !order.customerEmail.includes('orouwan-guest.com')) {
      await this.emailQueue.add(
        'order-confirmation',
      {
        data: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          customerPhone: order.customerPhone,
          items: order.items.map((item) => ({
            productName: item.productName,
            variantName: item.variantName,
            size: item.size,
            quantity: item.quantity,
            price: Number(item.price),
            imageUrl: item.imageUrl || undefined,
          })),
          subtotal: Number(order.subtotal),
          shippingCost: Number(order.shippingCost),
          discount: Number(order.discount),
          total: Number(order.total),
          paymentMethod: order.paymentMethod,
          shippingAddress: order.shippingAddress,
          status: order.status,
          createdAt: order.createdAt,
        },
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000, // 2s, 4s, 8s
        },
        removeOnComplete: true,
      },
    );
    }

    // ✅ ADD GUEST ACCOUNT INVITATION EMAIL TO QUEUE (Non-blocking)
    if (!userId && order.customerEmail && order.customerEmail.trim() !== '' && !order.customerEmail.includes('orouwan-guest.com')) {
      await this.emailQueue.add(
        'guest-account-invitation',
        {
          data: {
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            registerUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/register?email=${encodeURIComponent(order.customerEmail)}&name=${encodeURIComponent(order.customerName)}`,
          },
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: true,
        },
      );
    }

    // ✅ ADD ADMIN NOTIFICATION TO QUEUE
    await this.emailQueue.add(
      'admin-notification',
      {
        subject: `🆕 New Order: ${order.orderNumber}`,
        content: `${order.customerName} placed an order - ৳${Number(order.total).toLocaleString()} - ${order.items.length} item(s)`,
        orderNumber: order.orderNumber,
      },
      {
        attempts: 2,
        removeOnComplete: true,
      },
    );

    // Real-time admin notification
    await this.notifications
      .create({
        title: 'New Order Placed',
        message: `Order #${order.orderNumber} placed by ${order.customerName} for ৳${Number(order.total).toLocaleString()}`,
        type: 'new_order',
        link: `/orders/${order.id}`,
      })
      .catch(() => {});

    // Real-time low stock notifications
    for (const alert of lowStockAlerts) {
      await this.notifications
        .create({
          title: 'Low Stock Alert',
          message: `Product "${alert.name}" (${alert.sku}) size ${alert.size} is running low (remaining: ${alert.stock})`,
          type: 'low_stock',
          link: '/stock-management',
        })
        .catch(() => {});
    }

    // Dispatch Facebook CAPI Purchase Event asynchronously
    this.facebookCapi
      .sendPurchaseEvent(order, clientIp, userAgent)
      .catch((err) => {
        this.logger.error('Failed to send Facebook CAPI Purchase event:', err);
      });

    return await this.mapOrderToResponse(order);
  }

  async getOrderById(
    orderId: number,
    userId?: string,
    sessionId?: string,
    isAdmin = false,
  ): Promise<OrderResponseDto> {
    if (!isAdmin && !userId && !sessionId) {
      throw new UnauthorizedException(
        'Authentication or session ID is required',
      );
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (!isAdmin) {
      // Verify ownership
      if (userId && order.userId !== userId) {
        throw new NotFoundException('Order not found');
      }

      if (!userId && sessionId && order.sessionId !== sessionId) {
        throw new NotFoundException('Order not found');
      }
    }

    return await this.mapOrderToResponse(order, { includeCosting: isAdmin });
  }

  async trackOrder(
    orderNumber: string,
    email?: string,
    phone?: string,
  ): Promise<OrderResponseDto> {
    if (!orderNumber || (!email && !phone)) {
      throw new BadRequestException(
        'Order number and either email or phone number are required',
      );
    }

    const where: any = {
      orderNumber: { equals: orderNumber.trim(), mode: 'insensitive' },
    };

    if (email && email.trim()) {
      where.customerEmail = {
        equals: email.trim().toLowerCase(),
        mode: 'insensitive',
      };
    } else if (phone && phone.trim()) {
      const digitsOnly = phone.replace(/\D/g, '');
      const last10Digits = digitsOnly.slice(-10);
      if (last10Digits.length < 10) {
        throw new BadRequestException('Invalid phone number format');
      }
      where.customerPhone = {
        endsWith: last10Digits,
      };
    }

    const order = await this.prisma.order.findFirst({
      where,
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found or details do not match');
    }

    return await this.mapOrderToResponse(order);
  }

  async getUserOrders(
    userId: string,
    page = 1,
    limit = 20,
  ): Promise<OrderListResponseDto> {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({
        where: { userId },
      }),
    ]);

    return {
      orders: await this.mapOrdersToResponse(orders),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getGuestOrders(
    sessionId: string,
    page = 1,
    limit = 20,
  ): Promise<OrderListResponseDto> {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { sessionId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.order.count({
        where: { sessionId },
      }),
    ]);

    return {
      orders: await this.mapOrdersToResponse(orders),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateOrderStatus(
    orderId: number,
    dto: UpdateOrderStatusDto,

    adminId?: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === 'cancelled' && dto.status !== 'cancelled') {
      throw new BadRequestException(
        'Cannot transition a cancelled order to another status',
      );
    }

    if (order.status === 'delivered' && dto.status !== 'delivered') {
      throw new BadRequestException(
        'Cannot change status of an already delivered order',
      );
    }

    const updateData: Record<string, unknown> = {
      status: dto.status,
    };

    // Stock is now deducted at order creation time.
    // Track whether stock was deducted (always true for successfully created orders).
    const stockDeductedStatuses = [
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
    ];
    const wasStockDeducted = stockDeductedStatuses.includes(order.status);

    // Handle status-specific logic
    // Stock deduction at 'processing' removed — already done at creation time.

    if (dto.status === 'delivered') {
      updateData.deliveredAt = new Date();
    }

    if (dto.status === 'cancelled') {
      updateData.cancelledAt = new Date();
      updateData.cancelReason = dto.cancelReason;
    }

    if (dto.trackingNumber) {
      updateData.trackingNumber = dto.trackingNumber;
    }

    let updatedOrder: Prisma.OrderGetPayload<{ include: { items: true } }>;
    let shouldSendStatusEmail = true;

    if (dto.status === 'cancelled' && wasStockDeducted) {
      // Atomically transition to cancelled and restore stock inside one transaction
      // so concurrent cancel calls cannot double-restore stock or send duplicate emails.
      const cancelResult = await this.prisma.$transaction(async (tx) => {
        const result = await tx.order.updateMany({
          where: { id: orderId, status: { not: 'cancelled' } },
          data: updateData,
        });

        if (result.count === 1) {
          await this.restoreStockForOrder(order, tx);
          if (order.discountId) {
            await tx.discount.updateMany({
              where: { id: order.discountId, usedCount: { gt: 0 } },
              data: { usedCount: { decrement: 1 } },
            });
          }
        }

        const refreshed = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        });
        if (!refreshed) {
          throw new NotFoundException('Order not found');
        }
        return { order: refreshed, didTransition: result.count === 1 };
      });
      updatedOrder = cancelResult.order;
      shouldSendStatusEmail = cancelResult.didTransition;
    } else {
      updatedOrder = await this.prisma.order.update({
        where: { id: orderId },
        data: updateData,
        include: { items: true },
      });
    }

    if (dto.status === 'cancelled' && wasStockDeducted && shouldSendStatusEmail) {
      try {
        await this.cacheInvalidation.invalidateStockCache();
      } catch (cacheErr) {
        this.logger.warn(
          `Failed to invalidate stock cache after order cancellation: ${cacheErr instanceof Error ? cacheErr.message : String(cacheErr)}`,
        );
      }
    }

    // ✅ ADD ORDER STATUS EMAIL TO QUEUE
    const emailTypeMap: Record<string, EmailType> = {
      confirmed: EmailType.ORDER_CONFIRMED,
      processing: EmailType.ORDER_PROCESSING,
      shipped: EmailType.ORDER_SHIPPED,
      delivered: EmailType.ORDER_DELIVERED,
      cancelled: EmailType.ORDER_CANCELLED,
    };

    const emailType = emailTypeMap[dto.status];
    if (shouldSendStatusEmail && emailType && updatedOrder.customerEmail && updatedOrder.customerEmail.trim() !== '' && !updatedOrder.customerEmail.includes('orouwan-guest.com')) {
      await this.emailQueue.add(
        'order-status',
        {
          data: {
            orderNumber: updatedOrder.orderNumber,
            customerName: updatedOrder.customerName,
            customerEmail: updatedOrder.customerEmail,
            customerPhone: updatedOrder.customerPhone,
            items: updatedOrder.items.map((item) => ({
              productName: item.productName,
              variantName: item.variantName,
              size: item.size,
              quantity: item.quantity,
              price: Number(item.price),
              imageUrl: item.imageUrl || undefined,
            })),
            subtotal: Number(updatedOrder.subtotal),
            shippingCost: Number(updatedOrder.shippingCost),
            discount: Number(updatedOrder.discount),
            total: Number(updatedOrder.total),
            paymentMethod: updatedOrder.paymentMethod,
            shippingAddress: updatedOrder.shippingAddress,
            status: updatedOrder.status,
            trackingNumber: updatedOrder.trackingNumber || undefined,
            createdAt: updatedOrder.createdAt,
          },
          status: emailType,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );
    }

    return await this.mapOrderToResponse(updatedOrder, {
      includeCosting: true,
    });
  }

  private async deductStockForOrder(
    order: Prisma.OrderGetPayload<{ include: { items: true } }>,
  ): Promise<void> {
    const orderData = order as unknown as {
      orderNumber: string;
      items: Array<{
        variantId: number;
        size: string;
        quantity: number;
        productName: string;
      }>;
    };

    // FIX: Use OR conditions to avoid cross-join bug (separate in-arrays would
    // match any combination of variantId + size, not just paired ones)
    const inventoryItems = await this.prisma.inventoryItem.findMany({
      where: {
        OR: orderData.items.map((item) => ({
          variantId: item.variantId,
          size: item.size,
        })),
      },
    });

    const inventoryMap = new Map(
      inventoryItems.map((inv) => [`${inv.variantId}-${inv.size}`, inv]),
    );

    await this.prisma.$transaction(async (tx) => {
      for (const item of orderData.items) {
        const inventory = inventoryMap.get(`${item.variantId}-${item.size}`);

        if (!inventory) {
          throw new BadRequestException(
            `Inventory not found for variant ${item.variantId} size ${item.size}`,
          );
        }

        if (inventory.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${item.productName} - Size ${item.size}`,
          );
        }

        const previousQuantity = inventory.stock;
        const newQuantity = inventory.stock - item.quantity;

        // Keep local map updated in case of duplicates in the same order
        inventory.stock = newQuantity;

        await tx.inventoryItem.update({
          where: { id: inventory.id },
          data: { stock: newQuantity },
        });

        await tx.stockMovement.create({
          data: {
            stockId: inventory.id,
            movementType: 'OUT',
            quantity: item.quantity,
            previousQuantity,
            newQuantity,
            reason: `Order ${orderData.orderNumber}`,
            userId: 'system',
          },
        });
      }
    });
  }

  private async restoreStockForOrder(
    order: Prisma.OrderGetPayload<{ include: { items: true } }>,
    txClient?: Prisma.TransactionClient,
  ): Promise<void> {
    const orderData = order as unknown as {
      orderNumber: string;
      items: Array<{
        variantId: number;
        size: string;
        quantity: number;
        productName: string;
      }>;
    };

    if (!orderData.items || orderData.items.length === 0) {
      return;
    }

    const runRestore = async (tx: Prisma.TransactionClient) => {
      const inventoryItems = await tx.inventoryItem.findMany({
        where: {
          OR: orderData.items.map((item) => ({
            variantId: item.variantId,
            size: item.size,
          })),
        },
      });

      const inventoryMap = new Map(
        inventoryItems.map((inv) => [`${inv.variantId}-${inv.size}`, inv]),
      );

      for (const item of orderData.items) {
        const inventory = inventoryMap.get(`${item.variantId}-${item.size}`);

        if (!inventory) continue; // Inventory might have been deleted — skip gracefully

        const updatedInventoryItem = await tx.inventoryItem.update({
          where: { id: inventory.id },
          data: { stock: { increment: item.quantity } },
        });

        const newQuantity = updatedInventoryItem.stock;
        const previousQuantity = newQuantity - item.quantity;

        // Keep local map updated
        inventory.stock = newQuantity;

        await tx.stockMovement.create({
          data: {
            stockId: inventory.id,
            movementType: 'IN',
            quantity: item.quantity,
            previousQuantity,
            newQuantity,
            reason: `Order cancelled: ${orderData.orderNumber}`,
            userId: 'system',
          },
        });
      }
    };

    if (txClient) {
      await runRestore(txClient);
    } else {
      await this.prisma.$transaction(runRestore);
    }
  }

  async getAllOrders(params: {
    page?: number;
    limit?: number;
    status?: string;
    excludeStatus?: string;
    search?: string;
    fromDate?: string;
    toDate?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    cursor?: string;
  }): Promise<OrderListResponseDto> {
    const {
      page = 1,
      limit = 20,
      status,
      excludeStatus,
      search,
      fromDate,
      toDate,
      paymentStatus,
      paymentMethod,
      cursor,
    } = params;
    const skip = cursor ? undefined : (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (status) {
      where.status = status as OrderStatus;
    } else if (excludeStatus) {
      where.status = { not: excludeStatus as OrderStatus };
    }

    if (paymentStatus && paymentStatus !== 'all') {
      where.paymentStatus = paymentStatus;
    }

    if (paymentMethod && paymentMethod !== 'all') {
      where.paymentMethod = paymentMethod as PaymentMethod;
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { customerEmail: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) {
        (where.createdAt as Record<string, Date>).gte = new Date(fromDate);
      }
      if (toDate) {
        (where.createdAt as Record<string, Date>).lte = new Date(toDate);
      }
    }

    const [orders, total, aggregates] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { items: true },
        orderBy: { id: 'desc' },
        ...(cursor
          ? { cursor: { id: parseInt(cursor, 10) }, skip: 1 }
          : { skip }),
        take: limit,
      }),
      this.prisma.order.count({ where }),
      this.prisma.order.aggregate({
        where,
        _sum: {
          total: true,
          receivedAmount: true,
        },
      }),
    ]);

    const nextCursor =
      orders.length === limit && orders.length > 0
        ? orders[orders.length - 1].id.toString()
        : undefined;

    return {
      orders: await this.mapOrdersToResponse(orders, { includeCosting: true }),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      totalReceivables: Number(aggregates?._sum?.total || 0),
      totalReceived: Number(aggregates?._sum?.receivedAmount || 0),
      nextCursor,
    };
  }

  async getOrderStats(): Promise<OrderStatsDto> {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );

    const [
      totalOrders,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
      todayOrders,
      todayRevenue,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'pending' } }),
      this.prisma.order.count({ where: { status: 'processing' } }),
      this.prisma.order.count({ where: { status: 'delivered' } }),
      this.prisma.order.count({ where: { status: 'cancelled' } }),
      this.prisma.order.aggregate({
        where: { status: { not: 'cancelled' } },
        _sum: { total: true },
      }),
      this.prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
      this.prisma.order.aggregate({
        where: {
          status: { not: 'cancelled' },
          createdAt: { gte: todayStart },
        },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      processingOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue: Number(totalRevenue._sum.total) || 0,
      todayOrders,
      todayRevenue: Number(todayRevenue._sum.total) || 0,
    };
  }

  async assignDeliveryAgent(
    orderId: number,
    deliveryAgentId: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { deliveryAgentId },
      include: { items: true },
    });

    return await this.mapOrderToResponse(updatedOrder, {
      includeCosting: true,
    });
  }

  async editOrder(
    orderId: number,
    dto: EditOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === 'cancelled') {
      throw new BadRequestException('Cannot edit a cancelled order');
    }

    const auditLogs: string[] = [];
    const timestamp = new Date().toISOString();

    // 1. Update Customer Info if provided
    let customerName = order.customerName;
    let customerEmail = order.customerEmail;
    let customerPhone = order.customerPhone;

    if (dto.customerName && dto.customerName !== order.customerName) {
      auditLogs.push(
        `Customer name changed from "${order.customerName}" to "${dto.customerName}"`,
      );
      customerName = dto.customerName;
    }
    if (dto.customerEmail && dto.customerEmail !== order.customerEmail) {
      auditLogs.push(
        `Customer email changed from "${order.customerEmail}" to "${dto.customerEmail}"`,
      );
      customerEmail = dto.customerEmail;
    }
    if (dto.customerPhone && dto.customerPhone !== order.customerPhone) {
      auditLogs.push(
        `Customer phone changed from "${order.customerPhone}" to "${dto.customerPhone}"`,
      );
      customerPhone = dto.customerPhone;
    }

    // Payment fields update
    let paymentMethod = order.paymentMethod;
    let paymentStatus = order.paymentStatus;
    let receivedAmount = Number(order.receivedAmount || 0);

    if (dto.paymentMethod && dto.paymentMethod !== order.paymentMethod) {
      if (dto.paymentMethod !== 'cod' && dto.paymentMethod !== 'online') {
        throw new BadRequestException('Invalid payment method');
      }
      auditLogs.push(
        `Payment method changed from "${order.paymentMethod}" to "${dto.paymentMethod}"`,
      );
      paymentMethod = dto.paymentMethod;
    }
    if (dto.paymentStatus && dto.paymentStatus !== order.paymentStatus) {
      auditLogs.push(
        `Payment status changed from "${order.paymentStatus}" to "${dto.paymentStatus}"`,
      );
      paymentStatus = dto.paymentStatus;
    }
    if (dto.receivedAmount !== undefined) {
      const newReceivedAmount = Number(dto.receivedAmount);
      if (newReceivedAmount !== Number(order.receivedAmount || 0)) {
        auditLogs.push(
          `Received amount changed from ৳${Number(order.receivedAmount || 0)} to ৳${newReceivedAmount}`,
        );
        receivedAmount = newReceivedAmount;
      }
    }

    // 2. Update Shipping Address if provided
    let shippingAddress = order.shippingAddress as Record<string, any>;
    if (dto.shippingAddress) {
      const oldAddressStr = JSON.stringify(shippingAddress);
      const newAddress = {
        address: dto.shippingAddress.address,
        apartment: dto.shippingAddress.apartment || null,
        shippingZone:
          dto.shippingAddress.shippingZone ||
          shippingAddress.shippingZone ||
          'dhaka',
      };
      if (JSON.stringify(newAddress) !== oldAddressStr) {
        auditLogs.push(
          `Shipping address updated to: ${newAddress.address}${newAddress.apartment ? ', ' + newAddress.apartment : ''} (Zone: ${newAddress.shippingZone})`,
        );
        shippingAddress = newAddress;
      }
    }

    // 3. Update items and handle inventory delta adjustments
    let subtotal = Number(order.subtotal);
    let itemsUpdated = false;

    if (dto.items) {
      itemsUpdated = true;
      const stockDeductedStatuses = [
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
      ];
      const wasStockDeducted = stockDeductedStatuses.includes(order.status);

      const oldItemsMap = new Map<string, any>();
      for (const item of order.items) {
        oldItemsMap.set(`${item.variantId}-${item.size}`, item);
      }

      const newItemsMap = new Map<string, EditOrderItemDto>();
      for (const item of dto.items) {
        const key = `${item.variantId}-${item.size}`;
        const existing = newItemsMap.get(key);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          newItemsMap.set(key, { ...item });
        }
      }

      const variantIds = Array.from(
        new Set(dto.items.map((item) => item.variantId)),
      );
      const variants = await this.prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: {
          product: true,
          color: true,
          inventory: true,
          images: { where: { sortOrder: 0 }, take: 1 },
        },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      const preparedItems: Array<{
        productId: number;
        variantId: number;
        productName: string;
        variantName: string;
        size: string;
        color: string;
        imageUrl: string;
        quantity: number;
        price: number;
        totalPrice: number;
      }> = [];

      let calculatedSubtotal = 0;

      const inventoryUpdates: Array<{
        inventoryId: number;
        movementType: 'IN' | 'OUT';
        delta: number;
        sku: string;
      }> = [];

      for (const [key, newItem] of newItemsMap.entries()) {
        const variant = variantMap.get(newItem.variantId);
        if (!variant || !variant.product) {
          throw new NotFoundException(
            `Product variant ${newItem.variantId} not found`,
          );
        }

        const oldItem = oldItemsMap.get(key);
        const oldQty = oldItem ? oldItem.quantity : 0;
        const deltaQty = newItem.quantity - oldQty;

        const inventoryItem = variant.inventory.find(
          (inv) => inv.size === newItem.size,
        );
        if (!inventoryItem) {
          throw new NotFoundException(
            `Inventory item not found for variant ${newItem.variantId} and size ${newItem.size}`,
          );
        }

        if (deltaQty > 0 && inventoryItem.stock < deltaQty) {
          throw new BadRequestException(
            `Insufficient stock for ${variant.product.name} - Size ${newItem.size}. Requested delta: ${deltaQty}, Available stock: ${inventoryItem.stock}`,
          );
        }

        if (deltaQty !== 0) {
          auditLogs.push(
            `Item "${variant.product.name}" (Size: ${newItem.size}) quantity adjusted from ${oldQty} to ${newItem.quantity}`,
          );
          if (wasStockDeducted) {
            const movementType = deltaQty > 0 ? 'OUT' : 'IN';
            const absDelta = Math.abs(deltaQty);

            inventoryUpdates.push({
              inventoryId: inventoryItem.id,
              movementType,
              delta: absDelta,
              sku: inventoryItem.sku,
            });
          }
        }

        const price = Number(variant.product.price);
        const totalPrice = price * newItem.quantity;
        calculatedSubtotal += totalPrice;

        preparedItems.push({
          productId: variant.productId,
          variantId: newItem.variantId,
          productName: variant.product.name,
          variantName: variant.color?.name || '',
          size: newItem.size,
          color: variant.color?.name || '',
          imageUrl: variant.images[0]?.imageUrl || '',
          quantity: newItem.quantity,
          price,
          totalPrice,
        });
      }

      for (const [key, oldItem] of oldItemsMap.entries()) {
        if (!newItemsMap.has(key)) {
          auditLogs.push(
            `Item "${oldItem.productName}" (Size: ${oldItem.size}) was removed from order (Qty: ${oldItem.quantity})`,
          );
          if (wasStockDeducted) {
            const inventoryItem = await this.prisma.inventoryItem.findFirst({
              where: { variantId: oldItem.variantId, size: oldItem.size },
            });
            if (inventoryItem) {
              inventoryUpdates.push({
                inventoryId: inventoryItem.id,
                movementType: 'IN',
                delta: oldItem.quantity,
                sku: inventoryItem.sku,
              });
            }
          }
        }
      }

      await this.prisma.$transaction(async (tx) => {
        for (const update of inventoryUpdates) {
          const updatedInv = await tx.inventoryItem.update({
            where: { id: update.inventoryId },
            data: {
              stock:
                update.movementType === 'OUT'
                  ? { decrement: update.delta }
                  : { increment: update.delta },
            },
          });

          const newQuantity = updatedInv.stock;
          const previousQuantity =
            update.movementType === 'OUT'
              ? newQuantity + update.delta
              : newQuantity - update.delta;

          if (update.movementType === 'OUT' && newQuantity < 0) {
            throw new BadRequestException(
              `Insufficient stock for SKU ${update.sku} (available: ${previousQuantity})`,
            );
          }

          await tx.stockMovement.create({
            data: {
              stockId: update.inventoryId,
              movementType: update.movementType,
              quantity: update.delta,
              previousQuantity,
              newQuantity,
              reason: `Order edit: ${order.orderNumber}`,
              userId: 'admin',
            },
          });
        }

        await tx.orderItem.deleteMany({
          where: { orderId },
        });

        await tx.orderItem.createMany({
          data: preparedItems.map((item) => ({
            ...item,
            orderId,
          })),
        });
      });

      subtotal = calculatedSubtotal;
    }

    // 4. Calculate Discount
    let discountAmount = Number(order.discount);
    let discountId = order.discountId;

    if (dto.discount !== undefined) {
      discountAmount = dto.discount;
      discountId = null; // Manual discount override clears coupon association
      if (discountAmount !== Number(order.discount)) {
        auditLogs.push(
          `Discount manually set to ৳${discountAmount} (was ৳${Number(order.discount)})`,
        );
      }
    } else if (itemsUpdated || dto.couponCode !== undefined) {
      const activeCouponCode =
        dto.couponCode !== undefined
          ? dto.couponCode
          : order.discountId
            ? (
                await this.prisma.discount.findUnique({
                  where: { id: order.discountId },
                })
              )?.code || undefined
            : undefined;
      const currentItems = await this.prisma.orderItem.findMany({
        where: { orderId },
      });

      if (activeCouponCode) {
        const productIds = currentItems.map((item) => item.productId);
        const products = await this.prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, categoryId: true },
        });
        const productCategoryMap = new Map(
          products.map((p) => [p.id, p.categoryId]),
        );

        const discountResult = await this.discounts.calculateDiscounts(
          currentItems.map((item) => ({
            productId: item.productId,
            categoryId: productCategoryMap.get(item.productId) || 0,
            quantity: item.quantity,
            price: Number(item.price),
          })),
          activeCouponCode,
          customerEmail,
          order.userId || undefined,
          order.customerPhone || undefined,
        );
        discountAmount = discountResult.totalDiscount;
        discountId = discountResult.appliedDiscounts[0]?.discountId || null;
      } else {
        discountAmount = 0;
        discountId = null;
      }
      if (discountAmount !== Number(order.discount)) {
        auditLogs.push(
          `Discount changed from ৳${Number(order.discount)} to ৳${discountAmount}`,
        );
      }
    }

    // 5. Calculate Shipping Cost
    const finalPriceAfterDiscount = Math.max(0, subtotal - discountAmount);
    let shippingCost = Number(order.shippingCost);
    if (dto.shippingCost !== undefined) {
      shippingCost = dto.shippingCost;
      if (shippingCost !== Number(order.shippingCost)) {
        auditLogs.push(
          `Shipping cost manually set to ৳${shippingCost} (was ৳${Number(order.shippingCost)})`,
        );
      }
    } else {
      const shippingZone = shippingAddress.shippingZone || 'dhaka';
      shippingCost = await this.shippingSettings.calculateShippingCost(
        shippingZone,
        finalPriceAfterDiscount,
        order.customerEmail,
        order.userId || undefined,
        order.id,
      );
      if (shippingCost !== Number(order.shippingCost)) {
        auditLogs.push(
          `Shipping cost changed from ৳${Number(order.shippingCost)} to ৳${shippingCost}`,
        );
      }
    }

    // 6. Calculate new total
    const total = Math.max(0, finalPriceAfterDiscount + shippingCost);
    const oldTotal = Number(order.total);
    if (total !== oldTotal) {
      auditLogs.push(`Order total changed from ৳${oldTotal} to ৳${total}`);
      if (total < oldTotal) {
        const refund = oldTotal - total;
        auditLogs.push(`Refund due to customer: ৳${refund}`);
      } else {
        const balance = total - oldTotal;
        auditLogs.push(`Additional balance due: ৳${balance}`);
      }
    }

    // 7. Format notes with audit logs
    let notes = order.notes || '';
    if (auditLogs.length > 0) {
      const logHeader = `\n--- Order Edited on ${new Date(timestamp).toLocaleString()} ---\n`;
      const logBody = auditLogs.map((log) => `- ${log}`).join('\n');
      notes = notes + logHeader + logBody + '\n';
    }
    if (dto.notes && dto.notes !== order.notes) {
      notes = dto.notes;
    }

    // 8. Update/Upsert costing information if provided
    if (
      dto.productCost !== undefined ||
      dto.marketingCost !== undefined ||
      dto.actualShippingCost !== undefined ||
      dto.otherCosts !== undefined
    ) {
      const existingCosting = await this.prisma.orderCosting.findUnique({
        where: { orderId },
      });

      const productCostUpdate = dto.productCost !== undefined ? dto.productCost : (existingCosting ? Number(existingCosting.productCost) : 0);
      const marketingCostUpdate = dto.marketingCost !== undefined ? dto.marketingCost : (existingCosting ? Number(existingCosting.marketingCost) : 0);
      const actualShippingCostUpdate = dto.actualShippingCost !== undefined ? dto.actualShippingCost : (existingCosting ? Number(existingCosting.actualShippingCost) : 0);
      const otherCostsUpdate = dto.otherCosts !== undefined ? dto.otherCosts : (existingCosting ? Number(existingCosting.otherCosts) : 0);

      await this.prisma.orderCosting.upsert({
        where: { orderId },
        update: {
          productCost: productCostUpdate,
          marketingCost: marketingCostUpdate,
          actualShippingCost: actualShippingCostUpdate,
          otherCosts: otherCostsUpdate,
        },
        create: {
          orderId,
          productCost: productCostUpdate,
          marketingCost: marketingCostUpdate,
          actualShippingCost: actualShippingCostUpdate,
          otherCosts: otherCostsUpdate,
        },
      });
    }

    // 9. Update DB
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress: shippingAddress as any,
        subtotal,
        discount: discountAmount,
        discountId,
        shippingCost,
        total,
        notes,
        paymentMethod,
        paymentStatus,
        receivedAmount,
      },
      include: {
        items: true,
      },
    });

    if (dto.items !== undefined) {
      try {
        await this.cacheInvalidation.invalidateStockCache();
      } catch (cacheErr) {
        this.logger.warn(
          `Failed to invalidate stock cache after order edit: ${cacheErr instanceof Error ? cacheErr.message : String(cacheErr)}`,
        );
      }
    }

    return await this.mapOrderToResponse(updatedOrder, {
      includeCosting: true,
    });
  }
}
