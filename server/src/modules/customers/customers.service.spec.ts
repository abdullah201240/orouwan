import { Test, TestingModule } from '@nestjs/testing';
import { CustomersService } from './customers.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';

describe('CustomersService', () => {
  let service: CustomersService;

  const mockPrisma = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    order: {
      groupBy: jest.fn(),
      aggregate: jest.fn(),
      findMany: jest.fn(),
    },
    cartItem: {
      findMany: jest.fn(),
    },
  };

  const mockRedis = {
    get: jest.fn(),
    scan: jest.fn(),
  };

  const mockUser = {
    id: 'user-uuid-1',
    name: 'John Doe',
    email: 'john@example.com',
    emailVerified: true,
    image: '/avatars/john.jpg',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-06-01'),
    _count: { orders: 5 },
    orders: [
      { total: 1500, createdAt: new Date('2024-05-01'), status: 'delivered' },
    ],
    accounts: [{ providerId: 'google' }],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<CustomersService>(CustomersService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getCustomers', () => {
    it('should return paginated customers with lifetime value', async () => {
      mockPrisma.user.findMany.mockResolvedValue([mockUser]);
      mockPrisma.user.count.mockResolvedValue(1);
      mockPrisma.order.groupBy.mockResolvedValue([
        { userId: 'user-uuid-1', _sum: { total: 5000 } },
      ]);

      const result = await service.getCustomers({ page: 1, limit: 20 });

      expect(result.customers).toHaveLength(1);
      expect(result.customers[0].name).toBe('John Doe');
      expect(result.customers[0].totalOrders).toBe(5);
      expect(result.customers[0].lifetimeValue).toBe(5000);
      expect(result.customers[0].providers).toEqual(['google']);
      expect(result.total).toBe(1);
    });

    it('should apply search filter', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);

      await service.getCustomers({ search: 'john' });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { name: { contains: 'john', mode: 'insensitive' } },
              { email: { contains: 'john', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('should apply verified filter', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);

      await service.getCustomers({ verified: 'true' });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ emailVerified: true }),
        }),
      );
    });

    it('should not apply verified filter when value is all', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);

      await service.getCustomers({ verified: 'all' });

      const call = mockPrisma.user.findMany.mock.calls[0][0];
      expect(call.where.emailVerified).toBeUndefined();
    });
  });

  describe('getCustomerStats', () => {
    it('should return customer statistics', async () => {
      mockPrisma.user.count
        .mockResolvedValueOnce(500) // total
        .mockResolvedValueOnce(20) // new this month
        .mockResolvedValueOnce(100); // with orders
      mockPrisma.order.aggregate.mockResolvedValue({
        _sum: { total: 100000 },
        _avg: { total: 1000 },
        _count: { id: 200 },
      });

      const result = await service.getCustomerStats();

      expect(result.totalCustomers).toBe(500);
      expect(result.newThisMonth).toBe(20);
      expect(result.activeCustomers).toBe(100);
      expect(result.totalRevenue).toBe(100000);
      expect(result.averageOrderValue).toBe(1000);
    });
  });

  describe('getCustomerById', () => {
    it('should return customer details with orders and sessions', async () => {
      const fullUser = {
        ...mockUser,
        accounts: [{ id: 1, providerId: 'google', createdAt: new Date() }],
        sessions: [
          {
            id: 's1',
            createdAt: new Date(),
            ipAddress: '127.0.0.1',
            userAgent: 'Chrome',
          },
        ],
        orders: [
          {
            id: 1,
            orderNumber: 'ORD-001',
            status: 'delivered',
            paymentMethod: 'cod',
            paymentStatus: 'paid',
            subtotal: 1000,
            shippingCost: 80,
            discount: 0,
            total: 1080,
            createdAt: new Date('2024-05-01'),
            deliveredAt: new Date('2024-05-05'),
            cancelledAt: null,
            shippingAddress: 'Dhaka',
            items: [
              {
                id: 1,
                productName: 'Shirt',
                variantName: 'Red',
                size: 'M',
                color: 'Red',
                imageUrl: '/img.jpg',
                quantity: 2,
                price: 500,
                totalPrice: 1000,
              },
            ],
          },
        ],
      };
      mockPrisma.user.findUnique.mockResolvedValue(fullUser);

      const result = await service.getCustomerById('user-uuid-1');

      expect(result).not.toBeNull();
      expect(result!.totalOrders).toBe(1);
      expect(result!.lifetimeValue).toBe(1080);
      expect(result!.activeSessions).toBe(1);
      expect(result!.deliveredOrders).toBe(1);
    });

    it('should return null when customer not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await service.getCustomerById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('getActiveCarts', () => {
    it('should return grouped active carts', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([
        {
          id: 1,
          sessionId: 'user-uuid-1',
          variantId: 10,
          size: 'M',
          quantity: 2,
          deletedAt: null,
          createdAt: new Date('2024-06-01'),
          updatedAt: new Date('2024-06-01'),
          variant: {
            productId: 100,
            product: { id: 100, name: 'Shirt', price: 500 },
            color: { name: 'Red' },
            images: [{ imageUrl: '/img.jpg' }],
          },
        },
      ]);
      mockPrisma.user.findMany.mockResolvedValue([
        {
          id: 'user-uuid-1',
          name: 'John',
          email: 'john@example.com',
          image: null,
        },
      ]);

      const result = await service.getActiveCarts();

      expect(result).toHaveLength(1);
      expect(result[0].sessionId).toBe('user-uuid-1');
      expect(result[0].itemsCount).toBe(2);
      expect(result[0].totalPrice).toBe(1000); // 500 * 2
    });

    it('should return empty array when no active carts', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([]);

      const result = await service.getActiveCarts();

      expect(result).toEqual([]);
    });
  });

  describe('getActiveCheckouts', () => {
    it('should return empty array when no checkout sessions', async () => {
      mockRedis.scan.mockResolvedValue([]);

      const result = await service.getActiveCheckouts();

      expect(result).toEqual([]);
    });

    it('should return checkout sessions with cart data', async () => {
      mockRedis.scan.mockResolvedValue(['checkout-session:session-1']);
      mockRedis.get.mockResolvedValue(
        JSON.stringify({
          email: 'guest@example.com',
          firstName: 'Jane',
          lastName: 'Doe',
          shippingZone: 'dhaka',
          paymentMethod: 'cod',
          updatedAt: new Date('2024-06-01').toISOString(),
        }),
      );
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockPrisma.order.findMany.mockResolvedValue([]);

      const result = await service.getActiveCheckouts();

      expect(result).toHaveLength(1);
      expect(result[0].customer.email).toBe('guest@example.com');
      expect(result[0].customer.name).toBe('Jane Doe');
      expect(result[0].converted).toBe(false);
    });
  });
});
