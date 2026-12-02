import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CartService } from './cart.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { DiscountsService } from '../discounts/discounts.service';

describe('CartService', () => {
  let service: CartService;

  const mockPrisma = {
    cartItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    productVariant: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockDiscounts = {
    calculateDiscounts: jest.fn(),
  };

  const sessionId = 'session-abc123';

  const mockCartItem = {
    id: 1,
    sessionId,
    variantId: 10,
    quantity: 2,
    size: 'M',
    deletedAt: null,
    createdAt: new Date('2024-06-01'),
    updatedAt: new Date('2024-06-01'),
  };

  const mockVariant = {
    id: 10,
    productId: 100,
    slug: 't-shirt',
    color: { name: 'Red' },
    images: [{ imageUrl: '/img.jpg' }],
    inventory: [{ id: 1, size: 'M', sku: 'TSHIRT-RED-M', stock: 50 }],
    product: {
      id: 100,
      name: 'T-Shirt',
      price: 500,
      categoryId: 1,
      category: { id: 1, name: 'Clothing' },
    },
  };

  const emptyCartResponse = {
    id: sessionId,
    sessionId,
    items: [],
    totalItems: 0,
    totalPrice: 0,
    discount: 0,
    appliedDiscounts: [],
    isFirstOrderDiscountAvailable: false,
    finalPrice: 0,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: DiscountsService, useValue: mockDiscounts },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getCart', () => {
    it('should skip cache when coupon code is provided', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      await service.getCart(sessionId, 'SAVE10');

      expect(mockRedis.get).not.toHaveBeenCalled();
    });

    it('should return cached cart when no coupon/email/userId', async () => {
      const cachedCart = { ...emptyCartResponse, totalItems: 3 };
      mockRedis.get.mockResolvedValue(JSON.stringify(cachedCart));

      const result = await service.getCart(sessionId);

      expect(result).toEqual(cachedCart);
      expect(mockPrisma.cartItem.findMany).not.toHaveBeenCalled();
    });

    it('should fetch from database when cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      const result = await service.getCart(sessionId);

      expect(result.totalItems).toBe(0);
      expect(result.items).toEqual([]);
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should build cart with items and apply discounts', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.cartItem.findMany.mockResolvedValue([mockCartItem]);
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 100,
        appliedDiscounts: [
          {
            discountId: 1,
            name: 'Summer Sale',
            amount: 100,
            type: 'percentage',
            value: 10,
          },
        ],
      });

      const result = await service.getCart(sessionId);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productName).toBe('T-Shirt');
      expect(result.totalPrice).toBe(1000); // 500 * 2
      expect(result.discount).toBe(100);
      expect(result.finalPrice).toBe(900);
    });

    it('should validate coupon even when cart is empty', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      await service.getCart(sessionId, 'SAVE10', 'user@example.com');

      expect(mockDiscounts.calculateDiscounts).toHaveBeenCalledWith(
        [],
        'SAVE10',
        'user@example.com',
        undefined,
      );
      expect(mockRedis.set).not.toHaveBeenCalled();
    });

    it('should NOT write to shared cart cache when couponCode is provided with items', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([mockCartItem]);
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 200,
        appliedDiscounts: [
          {
            discountId: 2,
            name: 'VIP Coupon',
            amount: 200,
            type: 'fixed_amount',
            value: 200,
          },
        ],
      });

      const result = await service.getCart(sessionId, 'VIP200');

      expect(result.discount).toBe(200);
      expect(result.finalPrice).toBe(800);
      expect(mockRedis.get).not.toHaveBeenCalled();
      expect(mockRedis.set).not.toHaveBeenCalled();
    });
  });

  describe('addToCart', () => {
    it('should add new items to cart', async () => {
      mockPrisma.productVariant.findMany.mockResolvedValue([mockVariant]);
      mockPrisma.cartItem.findMany
        .mockResolvedValueOnce([]) // existing items check
        .mockResolvedValueOnce([]); // getCartFromDatabase call

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          cartItem: {
            create: jest.fn().mockResolvedValue(mockCartItem),
            update: jest.fn(),
          },
        });
      });

      mockPrisma.productVariant.findMany
        .mockResolvedValueOnce([mockVariant])
        .mockResolvedValueOnce([mockVariant]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      const result = await service.addToCart(sessionId, {
        items: [{ variantId: 10, quantity: 2, size: 'M' }],
      });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockRedis.del).toHaveBeenCalled();
    });

    it('should throw NotFoundException when variant not found', async () => {
      mockPrisma.productVariant.findMany.mockResolvedValue([]);
      mockPrisma.cartItem.findMany.mockResolvedValue([]);

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          cartItem: {
            create: jest.fn(),
            update: jest.fn(),
          },
        });
      });

      await expect(
        service.addToCart(sessionId, {
          items: [{ variantId: 999, quantity: 1, size: 'M' }],
        } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return current cart when no items provided', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      const result = await service.addToCart(sessionId, { items: [] });

      expect(result.totalItems).toBe(0);
    });
  });

  describe('removeFromCart', () => {
    it('should soft-delete a cart item', async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue(mockCartItem);
      mockPrisma.cartItem.update.mockResolvedValue({
        ...mockCartItem,
        deletedAt: new Date(),
      });
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      await service.removeFromCart(sessionId, 1);

      expect(mockPrisma.cartItem.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      });
      expect(mockRedis.del).toHaveBeenCalled();
    });

    it('should throw NotFoundException when item not found', async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue(null);

      await expect(service.removeFromCart(sessionId, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when item belongs to different session', async () => {
      mockPrisma.cartItem.findUnique.mockResolvedValue({
        ...mockCartItem,
        sessionId: 'other-session',
      });

      await expect(service.removeFromCart(sessionId, 1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('clearCart', () => {
    it('should soft-delete all cart items and clear cache', async () => {
      mockPrisma.cartItem.updateMany.mockResolvedValue({ count: 3 });

      await service.clearCart(sessionId);

      expect(mockPrisma.cartItem.updateMany).toHaveBeenCalledWith({
        where: { sessionId, deletedAt: null },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      });
      expect(mockRedis.del).toHaveBeenCalledWith(`cart:${sessionId}`);
    });
  });

  describe('updateCart', () => {
    it('should return current cart when no items provided', async () => {
      mockPrisma.cartItem.findMany.mockResolvedValue([]);
      mockDiscounts.calculateDiscounts.mockResolvedValue({
        totalDiscount: 0,
        appliedDiscounts: [],
      });

      const result = await service.updateCart(sessionId, { items: [] });

      expect(result.totalItems).toBe(0);
    });
  });
});
