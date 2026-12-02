import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { DiscountsService } from '../discounts/discounts.service';
import { ShippingSettingsService } from '../shipping-settings/shipping-settings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FacebookCapiService } from '../facebook-capi/facebook-capi.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';

describe('OrdersService', () => {
  let service: OrdersService;

  const mockPrisma = {
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    orderItem: {
      findMany: jest.fn(),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
    productVariant: {
      findMany: jest.fn(),
    },
    inventoryItem: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    cartItem: {
      updateMany: jest.fn(),
    },
    discount: {
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      fields: { usageLimit: 'usageLimit' },
    },
    stockMovement: {
      create: jest.fn(),
    },
    orderCosting: {
      findUnique: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
    setIfNotExists: jest.fn(),
    del: jest.fn(),
    incr: jest.fn(),
  };

  const mockDiscounts = {
    calculateDiscounts: jest.fn(),
  };

  const mockShippingSettings = {
    calculateShippingCost: jest.fn(),
  };

  const mockEmailQueue = {
    add: jest.fn(),
  };

  const mockOrder = {
    id: 1,
    orderNumber: 'ORUWAN-10001',
    userId: null,
    sessionId: 'session-1',
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    customerPhone: '01700000000',
    shippingAddress: { address: 'Dhaka', shippingZone: 'dhaka' },
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    subtotal: 2000,
    shippingCost: 80,
    discount: 0,
    total: 2080,
    status: 'pending',
    notes: null,
    trackingNumber: null,
    deliveredAt: null,
    cancelledAt: null,
    cancelReason: null,
    createdAt: new Date('2024-06-01'),
    updatedAt: new Date('2024-06-01'),
    items: [
      {
        id: 1,
        productId: 100,
        variantId: 10,
        productName: 'T-Shirt',
        variantName: 'Red',
        size: 'M',
        color: 'Red',
        imageUrl: '/img.jpg',
        quantity: 2,
        price: 1000,
        totalPrice: 2000,
      },
    ],
  };

  const mockNotifications = {
    create: jest.fn().mockResolvedValue({}),
  };

  const mockFacebookCapi = {
    sendPurchaseEvent: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    mockPrisma.order.aggregate.mockResolvedValue({
      _sum: {
        total: 0,
        receivedAmount: 0,
      },
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: DiscountsService, useValue: mockDiscounts },
        { provide: ShippingSettingsService, useValue: mockShippingSettings },
        { provide: 'BullQueue_email-queue', useValue: mockEmailQueue },
        { provide: NotificationsService, useValue: mockNotifications },
        { provide: FacebookCapiService, useValue: mockFacebookCapi },
        {
          provide: CacheInvalidationService,
          useValue: {
            invalidateStockCache: jest.fn().mockResolvedValue(undefined),
            invalidateProductCache: jest.fn().mockResolvedValue(undefined),
            invalidateDiscountCache: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getOrderById', () => {
    it('should throw UnauthorizedException when called with no userId, no sessionId, and not admin (fail closed)', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.getOrderById(1001, undefined, undefined),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return an order by id for matching guest sessionId and strip costing fields', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.orderCosting.findUnique.mockResolvedValue({
        productCost: 500,
        marketingCost: 100,
        actualShippingCost: 60,
        otherCosts: 40,
      });
      mockPrisma.product.findMany.mockResolvedValue([
        { id: 100, categoryId: 1, category: { name: 'Clothing' } },
      ]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getOrderById(1, undefined, 'session-1');

      expect(result.orderNumber).toBe('ORUWAN-10001');
      expect(result.total).toBe(2080);
      expect(result).not.toHaveProperty('productCost');
      expect(result).not.toHaveProperty('marketingCost');
      expect(result).not.toHaveProperty('actualShippingCost');
      expect(result).not.toHaveProperty('otherCosts');
      expect(result).not.toHaveProperty('actualProfit');
    });

    it('should strip internal costing fields for customer order lookup', async () => {
      const userOrder = { ...mockOrder, userId: 'user-1' };
      mockPrisma.order.findUnique.mockResolvedValue(userOrder);
      mockPrisma.orderCosting.findUnique.mockResolvedValue({
        productCost: 500,
        marketingCost: 100,
        actualShippingCost: 60,
        otherCosts: 40,
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getOrderById(1, 'user-1', undefined);

      expect(result.orderNumber).toBe('ORUWAN-10001');
      expect(result).not.toHaveProperty('productCost');
      expect(result).not.toHaveProperty('marketingCost');
      expect(result).not.toHaveProperty('actualShippingCost');
      expect(result).not.toHaveProperty('otherCosts');
      expect(result).not.toHaveProperty('actualProfit');
    });

    it('should include internal costing fields for verified admin lookup', async () => {
      mockPrisma.order.findUnique.mockResolvedValue({
        ...mockOrder,
        receivedAmount: 2080,
      });
      mockPrisma.orderCosting.findUnique.mockResolvedValue({
        productCost: 500,
        marketingCost: 100,
        actualShippingCost: 60,
        otherCosts: 40,
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getOrderById(1, undefined, undefined, true);

      expect(result.orderNumber).toBe('ORUWAN-10001');
      expect(result.productCost).toBe(500);
      expect(result.marketingCost).toBe(100);
      expect(result.actualShippingCost).toBe(60);
      expect(result.otherCosts).toBe(40);
      expect(result.actualProfit).toBe(1380);
    });

    it('should throw NotFoundException when order not found', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);

      await expect(
        service.getOrderById(999, undefined, 'session-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when userId does not match', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);

      await expect(service.getOrderById(1, 'other-user')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when sessionId does not match for guest', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.getOrderById(1, undefined, 'other-session'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('trackOrder', () => {
    it('should return order by orderNumber and email', async () => {
      mockPrisma.order.findFirst.mockResolvedValue(mockOrder);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.trackOrder(
        'ORUWAN-10001',
        'john@example.com',
      );

      expect(result.orderNumber).toBe('ORUWAN-10001');
      expect(mockPrisma.order.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            orderNumber: expect.any(Object),
            customerEmail: expect.any(Object),
          }),
        }),
      );
    });

    it('should return order by orderNumber and phone', async () => {
      mockPrisma.order.findFirst.mockResolvedValue(mockOrder);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.trackOrder(
        'ORUWAN-10001',
        undefined,
        '01700000000',
      );

      expect(result.orderNumber).toBe('ORUWAN-10001');
      expect(mockPrisma.order.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            orderNumber: expect.any(Object),
            customerPhone: { endsWith: '1700000000' },
          }),
        }),
      );
    });

    it('should throw BadRequestException when params missing', async () => {
      await expect(service.trackOrder('ORUWAN-10001', '', '')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when order not found', async () => {
      mockPrisma.order.findFirst.mockResolvedValue(null);

      await expect(
        service.trackOrder('ORUWAN-99999', 'wrong@example.com'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserOrders', () => {
    it('should return paginated user orders', async () => {
      mockPrisma.order.findMany.mockResolvedValue([mockOrder]);
      mockPrisma.order.count.mockResolvedValue(1);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getUserOrders('user-1');

      expect(result.orders).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('getGuestOrders', () => {
    it('should return paginated guest orders', async () => {
      mockPrisma.order.findMany.mockResolvedValue([mockOrder]);
      mockPrisma.order.count.mockResolvedValue(1);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getGuestOrders('session-1');

      expect(result.orders).toHaveLength(1);
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders with pagination', async () => {
      mockPrisma.order.findMany.mockResolvedValue([mockOrder]);
      mockPrisma.order.count.mockResolvedValue(1);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.getAllOrders({ page: 1, limit: 20 });

      expect(result.orders).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should apply status filter', async () => {
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      await service.getAllOrders({ status: 'pending' });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'pending' }),
        }),
      );
    });

    it('should apply search filter', async () => {
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      await service.getAllOrders({ search: 'john' });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { orderNumber: { contains: 'john', mode: 'insensitive' } },
              { customerEmail: { contains: 'john', mode: 'insensitive' } },
              { customerName: { contains: 'john', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('should apply date range filter', async () => {
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      await service.getAllOrders({
        fromDate: '2024-01-01',
        toDate: '2024-12-31',
      });

      const call = mockPrisma.order.findMany.mock.calls[0][0];
      expect(call.where.createdAt).toBeDefined();
    });

    it('should apply cursor-based pagination', async () => {
      mockPrisma.order.findMany.mockResolvedValue([mockOrder]);
      mockPrisma.order.count.mockResolvedValue(1);

      const result = await service.getAllOrders({ limit: 1, cursor: '42' });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          cursor: { id: 42 },
          skip: 1,
          take: 1,
        }),
      );
      expect(result.nextCursor).toBe(mockOrder.id.toString());
    });
  });

  describe('getOrderStats', () => {
    it('should return order statistics', async () => {
      mockPrisma.order.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(20) // pending
        .mockResolvedValueOnce(30) // processing
        .mockResolvedValueOnce(40) // delivered
        .mockResolvedValueOnce(10); // cancelled
      mockPrisma.order.aggregate
        .mockResolvedValueOnce({ _sum: { total: 500000 } }) // total revenue
        .mockResolvedValueOnce({ _sum: { total: 10000 } }); // today revenue
      mockPrisma.order.count.mockResolvedValueOnce(5); // today orders

      const result = await service.getOrderStats();

      expect(result.totalOrders).toBe(100);
      expect(result.pendingOrders).toBe(20);
      expect(result.deliveredOrders).toBe(40);
      expect(result.totalRevenue).toBe(500000);
      expect(result.todayOrders).toBe(5);
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status to delivered', async () => {
      const deliveredOrder = {
        ...mockOrder,
        status: 'delivered',
        deliveredAt: new Date(),
      };
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.order.update.mockResolvedValue(deliveredOrder);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.updateOrderStatus(1, {
        status: 'delivered',
      } as any);

      expect(result.status).toBe('delivered');
      expect(mockEmailQueue.add).toHaveBeenCalled();
    });

    it('should throw NotFoundException when order not found', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);

      await expect(
        service.updateOrderStatus(999, { status: 'shipped' } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should restore stock when cancelling order', async () => {
      const pendingOrder = { ...mockOrder, status: 'pending' };
      const cancelledOrder = { ...pendingOrder, status: 'cancelled' };
      mockPrisma.order.findUnique.mockResolvedValue(pendingOrder);
      const txOrderUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
      const txOrderFindUnique = jest.fn().mockResolvedValue(cancelledOrder);
      const txInventoryFindMany = jest
        .fn()
        .mockResolvedValue([{ id: 1, variantId: 10, size: 'M', stock: 50 }]);
      const txInventoryUpdate = jest.fn().mockResolvedValue({ stock: 52 });
      const txStockMovementCreate = jest.fn();

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          order: {
            updateMany: txOrderUpdateMany,
            findUnique: txOrderFindUnique,
          },
          inventoryItem: {
            findMany: txInventoryFindMany,
            update: txInventoryUpdate,
          },
          stockMovement: { create: txStockMovementCreate },
        });
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      await service.updateOrderStatus(1, {
        status: 'cancelled',
        cancelReason: 'Changed mind',
      } as any);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(txOrderUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1, status: { not: 'cancelled' } },
        }),
      );
      expect(txInventoryUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { increment: 2 } },
      });
    });

    it('should restore stock when cancelling a confirmed order', async () => {
      const confirmedOrder = { ...mockOrder, status: 'confirmed' };
      const cancelledOrder = { ...confirmedOrder, status: 'cancelled' };
      mockPrisma.order.findUnique.mockResolvedValue(confirmedOrder);
      const txOrderUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
      const txOrderFindUnique = jest.fn().mockResolvedValue(cancelledOrder);
      const txInventoryFindMany = jest
        .fn()
        .mockResolvedValue([{ id: 1, variantId: 10, size: 'M', stock: 50 }]);
      const txInventoryUpdate = jest.fn().mockResolvedValue({ stock: 52 });
      const txStockMovementCreate = jest.fn();

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          order: {
            updateMany: txOrderUpdateMany,
            findUnique: txOrderFindUnique,
          },
          inventoryItem: {
            findMany: txInventoryFindMany,
            update: txInventoryUpdate,
          },
          stockMovement: { create: txStockMovementCreate },
        });
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.updateOrderStatus(1, {
        status: 'cancelled',
        cancelReason: 'Customer request',
      } as any);

      expect(result.status).toBe('cancelled');
      expect(txOrderUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1, status: { not: 'cancelled' } },
        }),
      );
      expect(txInventoryUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { increment: 2 } },
      });
    });

    it('should not restore stock twice on concurrent cancel calls', async () => {
      const confirmedOrder = { ...mockOrder, status: 'confirmed' };
      const cancelledOrder = { ...confirmedOrder, status: 'cancelled' };
      mockPrisma.order.findUnique.mockResolvedValue(confirmedOrder);

      // Simulate second concurrent cancel where updateMany matches 0 rows
      const txOrderUpdateMany = jest.fn().mockResolvedValue({ count: 0 });
      const txOrderFindUnique = jest.fn().mockResolvedValue(cancelledOrder);
      const txInventoryFindMany = jest.fn();
      const txInventoryUpdate = jest.fn();
      const txStockMovementCreate = jest.fn();

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          order: {
            updateMany: txOrderUpdateMany,
            findUnique: txOrderFindUnique,
          },
          inventoryItem: {
            findMany: txInventoryFindMany,
            update: txInventoryUpdate,
          },
          stockMovement: { create: txStockMovementCreate },
        });
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      await service.updateOrderStatus(1, {
        status: 'cancelled',
        cancelReason: 'Duplicate cancel',
      } as any);

      expect(txOrderUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1, status: { not: 'cancelled' } },
        }),
      );
      expect(txInventoryUpdate).not.toHaveBeenCalled();
      expect(txStockMovementCreate).not.toHaveBeenCalled();
      expect(mockEmailQueue.add).not.toHaveBeenCalled();
    });
  });

  describe('createOrder (idempotency & atomic coupon usageLimit)', () => {
    const baseDto: any = {
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      customerPhone: '01700000000',
      shippingAddress: { address: 'Dhaka', shippingZone: 'dhaka' },
      paymentMethod: 'cod',
      items: [{ variantId: 10, size: 'M', quantity: 2 }],
    };

    const mockVariant = {
      id: 10,
      productId: 100,
      product: { id: 100, name: 'T-Shirt', price: 1000, categoryId: 1 },
      color: { name: 'Red' },
      inventory: [{ id: 1, variantId: 10, size: 'M', sku: 'TSH-RED-M', stock: 50 }],
      images: [{ imageUrl: '/img.jpg' }],
    };

    it('should acquire atomic Redis SET NX EX 60 lock for idempotencyKey and reject concurrent in-flight duplicate', async () => {
      mockRedis.setIfNotExists.mockResolvedValue(false);
      mockRedis.get.mockResolvedValue('pending');

      await expect(
        service.createOrder({ ...baseDto, idempotencyKey: 'idem-123' }, 'sess-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockRedis.setIfNotExists).toHaveBeenCalledWith(
        'order:idempotency:idem-123',
        'pending',
        60,
      );
    });

    it('should return existing order when idempotencyKey already completed', async () => {
      mockRedis.setIfNotExists.mockResolvedValue(false);
      mockRedis.get.mockResolvedValue('1');
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.createOrder(
        { ...baseDto, idempotencyKey: 'idem-done' },
        'sess-1',
      );

      expect(result.id).toBe(1);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('should release idempotency lock if order creation fails so retries can proceed', async () => {
      mockRedis.setIfNotExists.mockResolvedValue(true);
      mockPrisma.productVariant.findMany.mockResolvedValue([]); // causes NotFoundException

      await expect(
        service.createOrder({ ...baseDto, idempotencyKey: 'idem-fail' }, 'sess-1'),
      ).rejects.toThrow(NotFoundException);

      expect(mockRedis.del).toHaveBeenCalledWith('order:idempotency:idem-fail');
    });

    it('should not delete idempotency key or fail order if post-commit redis.set throws', async () => {
      mockRedis.setIfNotExists.mockResolvedValue(true);
      mockRedis.incr.mockResolvedValue(3);
      mockRedis.set.mockRejectedValueOnce(new Error('Redis timeout'));
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });
      mockShippingSettings.calculateShippingCost.mockResolvedValue(80);
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          order: { create: jest.fn().mockResolvedValue(mockOrder) },
          discount: { updateMany: jest.fn() },
          cartItem: { updateMany: jest.fn() },
          inventoryItem: {
            findFirst: jest.fn().mockResolvedValue({ id: 1, sku: 'TSH-RED-M', stock: 50 }),
            update: jest.fn().mockResolvedValue({ id: 1, stock: 48 }),
          },
          stockMovement: { create: jest.fn() },
        }),
      );
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.createOrder(
        { ...baseDto, idempotencyKey: 'idem-redis-err' },
        'sess-1',
      );

      expect(result.id).toBe(1);
      expect(mockRedis.del).not.toHaveBeenCalledWith('order:idempotency:idem-redis-err');
    });

    it('should enforce coupon usageLimit atomically inside $transaction and reject when count is 0', async () => {
      mockRedis.setIfNotExists.mockResolvedValue(true);
      mockRedis.incr.mockResolvedValue(2);
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 200,
        appliedDiscounts: [{ discountId: 7, name: 'VIP', type: 'percentage', amount: 200 }],
      });
      mockShippingSettings.calculateShippingCost.mockResolvedValue(80);

      const txDiscountUpdateMany = jest.fn().mockResolvedValue({ count: 0 });
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          order: { create: jest.fn().mockResolvedValue(mockOrder) },
          discount: {
            updateMany: txDiscountUpdateMany,
            fields: { usageLimit: 'usageLimit' },
          },
          cartItem: { updateMany: jest.fn() },
          inventoryItem: {
            findFirst: jest.fn().mockResolvedValue({ id: 1, sku: 'TSH-RED-M', stock: 50 }),
            update: jest.fn().mockResolvedValue({ id: 1, stock: 48 }),
          },
          stockMovement: { create: jest.fn() },
        }),
      );

      await expect(
        service.createOrder(
          { ...baseDto, couponCode: 'VIP', idempotencyKey: 'idem-coupon' },
          'sess-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(txDiscountUpdateMany).toHaveBeenCalledWith({
        where: {
          id: 7,
          OR: [
            { usageLimit: null },
            { usedCount: { lt: expect.anything() } },
          ],
        },
        data: { usedCount: { increment: 1 } },
      });
      expect(mockRedis.del).toHaveBeenCalledWith('order:idempotency:idem-coupon');
    });
  });

  describe('createOrder (core checkout flow & stock validation)', () => {
    const checkoutDto = {
      customerName: 'Jane Doe',
      customerEmail: 'jane@example.com',
      customerPhone: '01711111111',
      shippingAddress: { address: 'Gulshan, Dhaka', shippingZone: 'dhaka' },
      paymentMethod: 'cod' as const,
      couponCode: 'SAVE200',
      items: [{ variantId: 10, size: 'M', quantity: 2 }],
    };

    const mockVariant = {
      id: 10,
      productId: 100,
      product: { id: 100, name: 'T-Shirt', price: 1000, categoryId: 1 },
      color: { name: 'Red' },
      inventory: [{ id: 1, variantId: 10, size: 'M', sku: 'TSH-RED-M', stock: 10 }],
      images: [{ imageUrl: '/img.jpg' }],
    };

    it('should calculate subtotal, apply discount and shipping, decrement stock, and omit costing from customer response', async () => {
      mockRedis.incr.mockResolvedValue(42);
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 200,
        appliedDiscounts: [
          { discountId: 7, name: 'SAVE200', type: 'fixed', amount: 200 },
        ],
      });
      mockShippingSettings.calculateShippingCost.mockResolvedValue(80);

      const createdOrder = {
        ...mockOrder,
        id: 42,
        orderNumber: 'ORUWAN-10042',
        subtotal: 2000,
        discount: 200,
        shippingCost: 80,
        total: 1880,
      };
      const txOrderCreate = jest.fn().mockResolvedValue(createdOrder);
      const txDiscountUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
      const txInventoryUpdate = jest.fn().mockResolvedValue({ id: 1, stock: 8 });
      const txStockMovementCreate = jest.fn();

      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          order: { create: txOrderCreate },
          discount: {
            updateMany: txDiscountUpdateMany,
            fields: { usageLimit: 'usageLimit' },
          },
          cartItem: { updateMany: jest.fn() },
          inventoryItem: {
            findFirst: jest
              .fn()
              .mockResolvedValue({ id: 1, sku: 'TSH-RED-M', stock: 10 }),
            update: txInventoryUpdate,
          },
          stockMovement: { create: txStockMovementCreate },
        }),
      );
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.createOrder(checkoutDto, 'sess-happy');

      // Shipping is calculated on discounted subtotal (2000 - 200 = 1800)
      expect(mockShippingSettings.calculateShippingCost).toHaveBeenCalledWith(
        'dhaka',
        1800,
        'jane@example.com',
        undefined,
        undefined,
        '01711111111',
      );
      // Order persisted with computed subtotal, discount, shippingCost, total
      expect(txOrderCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            subtotal: 2000,
            discount: 200,
            shippingCost: 80,
            total: 1880,
          }),
        }),
      );
      // Atomic stock decrement
      expect(txInventoryUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { decrement: 2 } },
      });
      expect(txStockMovementCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            stockId: 1,
            movementType: 'OUT',
            quantity: 2,
            previousQuantity: 10,
            newQuantity: 8,
          }),
        }),
      );
      // Customer response includes totals and omits internal costing
      expect(result.subtotal).toBe(2000);
      expect(result.discount).toBe(200);
      expect(result.shippingCost).toBe(80);
      expect(result.total).toBe(1880);
      expect('costing' in result).toBe(false);
      expect(mockPrisma.orderCosting.findUnique).not.toHaveBeenCalled();
    });

    it('should reject when requested quantity exceeds available inventory', async () => {
      mockPrisma.productVariant.findMany.mockResolvedValue([
        {
          ...mockVariant,
          inventory: [
            { id: 1, variantId: 10, size: 'M', sku: 'TSH-RED-M', stock: 1 },
          ],
        },
      ]);

      await expect(
        service.createOrder(checkoutDto, 'sess-oos'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('editOrder (atomic inventory updates)', () => {
    it('should use atomic increment/decrement on inventoryItem.stock for confirmed orders', async () => {
      const confirmedOrder = { ...mockOrder, status: 'confirmed' };
      mockPrisma.order.findUnique.mockResolvedValue(confirmedOrder);
      mockPrisma.productVariant.findMany.mockResolvedValue([
        {
          id: 10,
          productId: 100,
          product: { id: 100, name: 'T-Shirt', price: 1000, categoryId: 1 },
          color: { name: 'Red' },
          inventory: [{ id: 1, variantId: 10, size: 'M', sku: 'TSH-RED-M', stock: 50 }],
          images: [{ imageUrl: '/img.jpg' }],
        },
      ]);

      const txInventoryUpdate = jest.fn().mockResolvedValue({ id: 1, stock: 47 });
      const txStockMovementCreate = jest.fn();
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: { update: txInventoryUpdate },
          stockMovement: { create: txStockMovementCreate },
          orderItem: { deleteMany: jest.fn(), createMany: jest.fn() },
        }),
      );
      mockPrisma.orderItem.findMany.mockResolvedValue([
        { ...mockOrder.items[0], quantity: 5, totalPrice: 5000 },
      ]);
      mockShippingSettings.calculateShippingCost.mockResolvedValue(80);
      mockPrisma.order.update.mockResolvedValue({
        ...confirmedOrder,
        subtotal: 5000,
        shippingCost: 80,
        total: 5080,
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.editOrder(1, {
        items: [{ variantId: 10, size: 'M', quantity: 5 }],
      });

      // Quantity changed from 2 -> 5 (delta +3 => OUT 3)
      expect(txInventoryUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { decrement: 3 } },
      });
      expect(txStockMovementCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            movementType: 'OUT',
            quantity: 3,
            previousQuantity: 50,
            newQuantity: 47,
          }),
        }),
      );
      expect(mockPrisma.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({
            subtotal: 5000,
            shippingCost: 80,
            total: 5080,
          }),
        }),
      );
      expect(result.subtotal).toBe(5000);
      expect(result.total).toBe(5080);
    });

    it('should atomically increment stock when item quantity decreases and recalculate totals', async () => {
      const confirmedOrder = {
        ...mockOrder,
        status: 'confirmed',
        subtotal: 3000,
        shippingCost: 80,
        total: 3080,
        items: [{ ...mockOrder.items[0], quantity: 3, totalPrice: 3000 }],
      };
      mockPrisma.order.findUnique.mockResolvedValue(confirmedOrder);
      mockPrisma.productVariant.findMany.mockResolvedValue([
        {
          id: 10,
          productId: 100,
          product: { id: 100, name: 'T-Shirt', price: 1000, categoryId: 1 },
          color: { name: 'Red' },
          inventory: [{ id: 1, variantId: 10, size: 'M', sku: 'TSH-RED-M', stock: 47 }],
          images: [{ imageUrl: '/img.jpg' }],
        },
      ]);

      const txInventoryUpdate = jest.fn().mockResolvedValue({ id: 1, stock: 49 });
      const txStockMovementCreate = jest.fn();
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: { update: txInventoryUpdate },
          stockMovement: { create: txStockMovementCreate },
          orderItem: { deleteMany: jest.fn(), createMany: jest.fn() },
        }),
      );
      mockPrisma.orderItem.findMany.mockResolvedValue([
        { ...mockOrder.items[0], quantity: 1, totalPrice: 1000 },
      ]);
      mockShippingSettings.calculateShippingCost.mockResolvedValue(120);
      mockPrisma.order.update.mockResolvedValue({
        ...confirmedOrder,
        subtotal: 1000,
        shippingCost: 120,
        total: 1120,
      });
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.editOrder(1, {
        items: [{ variantId: 10, size: 'M', quantity: 1 }],
      });

      // Quantity changed from 3 -> 1 (delta -2 => IN 2)
      expect(txInventoryUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { increment: 2 } },
      });
      expect(txStockMovementCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            movementType: 'IN',
            quantity: 2,
            previousQuantity: 47,
            newQuantity: 49,
          }),
        }),
      );
      expect(mockPrisma.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({
            subtotal: 1000,
            shippingCost: 120,
            total: 1120,
          }),
        }),
      );
      expect(result.subtotal).toBe(1000);
      expect(result.shippingCost).toBe(120);
      expect(result.total).toBe(1120);
    });
  });

  describe('assignDeliveryAgent', () => {
    it('should assign delivery agent to order', async () => {
      const updatedOrder = { ...mockOrder, deliveryAgentId: 'agent-1' };
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.order.update.mockResolvedValue(updatedOrder);
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);

      const result = await service.assignDeliveryAgent(1, 'agent-1');

      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { deliveryAgentId: 'agent-1' },
        include: { items: true },
      });
    });

    it('should throw NotFoundException when order not found', async () => {
      mockPrisma.order.findUnique.mockResolvedValue(null);

      await expect(service.assignDeliveryAgent(999, 'agent-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
