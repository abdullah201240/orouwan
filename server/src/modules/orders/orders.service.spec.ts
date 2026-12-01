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

describe('OrdersService', () => {
  let service: OrdersService;

  const mockPrisma = {
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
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
      mockPrisma.order.findUnique.mockResolvedValue(pendingOrder);
      mockPrisma.order.update.mockResolvedValue({
        ...pendingOrder,
        status: 'cancelled',
      });
      mockPrisma.inventoryItem.findMany.mockResolvedValue([
        { id: 1, variantId: 10, size: 'M', stock: 50 },
      ]);
      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          inventoryItem: { update: jest.fn().mockResolvedValue({ stock: 52 }) },
          stockMovement: { create: jest.fn() },
        });
      });
      mockPrisma.product.findMany.mockResolvedValue([]);

      await service.updateOrderStatus(1, {
        status: 'cancelled',
        cancelReason: 'Changed mind',
      } as any);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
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
