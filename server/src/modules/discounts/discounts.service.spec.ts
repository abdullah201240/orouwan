import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { DiscountsService } from './discounts.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { StorageService } from '../storage/storage.service';

describe('DiscountsService', () => {
  let service: DiscountsService;

  const mockPrisma = {
    discount: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    order: {
      count: jest.fn(),
    },
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidateDiscountCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockStorage = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
  };

  const items = [
    { productId: 1, categoryId: 1, quantity: 2, price: 500 },
    { productId: 2, categoryId: 1, quantity: 1, price: 1000 },
  ];

  const automaticPercentageDiscount = {
    id: 1,
    name: 'Summer Sale',
    type: 'percentage',
    value: 10,
    code: null,
    applyToAll: true,
    isActive: true,
    isFirstOrderOnly: false,
    startDate: null,
    endDate: null,
    usageLimit: null,
    usedCount: 0,
    products: [],
    categories: [],
    valueType: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscountsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
        { provide: StorageService, useValue: mockStorage },
      ],
    }).compile();

    service = module.get<DiscountsService>(DiscountsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('calculateDiscounts', () => {
    it('should return zero discount when no active discounts', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);

      const result = await service.calculateDiscounts(items);

      expect(result.totalDiscount).toBe(0);
      expect(result.appliedDiscounts).toEqual([]);
    });

    it('should apply automatic percentage discount', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([
        automaticPercentageDiscount,
      ]);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(items);

      // 10% of (500*2 + 1000*1) = 10% of 2000 = 200
      expect(result.totalDiscount).toBe(200);
      expect(result.appliedDiscounts).toHaveLength(1);
      expect(result.appliedDiscounts[0].type).toBe('percentage');
    });

    it('should apply automatic fixed amount discount', async () => {
      const fixedDiscount = {
        ...automaticPercentageDiscount,
        id: 2,
        name: 'Flat 200 Off',
        type: 'fixed_amount',
        value: 200,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([fixedDiscount]);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(items);

      expect(result.totalDiscount).toBe(200);
      expect(result.appliedDiscounts[0].type).toBe('fixed');
    });

    it('should throw NotFoundException for invalid coupon code', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(null);
      mockRedis.set.mockResolvedValue(undefined);

      await expect(
        service.calculateDiscounts(items, 'INVALID'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should apply valid coupon code', async () => {
      const couponDiscount = {
        id: 10,
        name: 'Welcome Coupon',
        type: 'percentage',
        value: 15,
        code: 'WELCOME15',
        applyToAll: true,
        isActive: true,
        isFirstOrderOnly: false,
        startDate: null,
        endDate: null,
        usageLimit: null,
        usedCount: 0,
        products: [],
        categories: [],
        valueType: null,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(couponDiscount);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(items, 'WELCOME15');

      // 15% of 2000 = 300
      expect(result.totalDiscount).toBe(300);
    });

    it('should throw NotFoundException for expired coupon', async () => {
      const expiredCoupon = {
        ...automaticPercentageDiscount,
        code: 'EXPIRED',
        startDate: new Date('2020-01-01'),
        endDate: new Date('2020-12-31'),
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(expiredCoupon);
      mockRedis.set.mockResolvedValue(undefined);

      await expect(
        service.calculateDiscounts(items, 'EXPIRED'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should skip first-order discount when user has existing orders', async () => {
      const firstOrderDiscount = {
        ...automaticPercentageDiscount,
        type: 'first_order',
        isFirstOrderOnly: true,
        value: 20,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([firstOrderDiscount]);
      mockPrisma.order.count.mockResolvedValue(3);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(
        items,
        undefined,
        'customer@example.com',
      );

      // Should skip first-order discount since customer has orders
      expect(result.totalDiscount).toBe(0);
    });

    it('should throw BadRequestException for first-order coupon when user has orders', async () => {
      const firstOrderCoupon = {
        ...automaticPercentageDiscount,
        id: 20,
        type: 'first_order',
        isFirstOrderOnly: true,
        code: 'FIRST20',
        value: 20,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(firstOrderCoupon);
      mockPrisma.order.count.mockResolvedValue(2);
      mockRedis.set.mockResolvedValue(undefined);

      await expect(
        service.calculateDiscounts(items, 'FIRST20', 'customer@example.com'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should enforce first-order coupon check when only phone is provided', async () => {
      const firstOrderCoupon = {
        ...automaticPercentageDiscount,
        id: 21,
        type: 'first_order',
        isFirstOrderOnly: true,
        code: 'FIRSTPHONE',
        value: 20,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(firstOrderCoupon);
      mockPrisma.order.count.mockResolvedValue(1);
      mockRedis.set.mockResolvedValue(undefined);

      await expect(
        service.calculateDiscounts(
          items,
          'FIRSTPHONE',
          undefined,
          undefined,
          '01711111111',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.order.count).toHaveBeenCalledWith({
        where: {
          OR: [{ customerPhone: '01711111111' }],
          status: { not: 'cancelled' },
        },
      });
    });

    it('should allow first-order coupon for phone-only guest with 0 previous orders', async () => {
      const firstOrderCoupon = {
        ...automaticPercentageDiscount,
        id: 22,
        type: 'first_order',
        isFirstOrderOnly: true,
        code: 'FIRSTPHONE2',
        value: 10,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([]);
      mockPrisma.discount.findFirst.mockResolvedValue(firstOrderCoupon);
      mockPrisma.order.count.mockResolvedValue(0);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(
        items,
        'FIRSTPHONE2',
        undefined,
        undefined,
        '01722222222',
      );

      expect(result.totalDiscount).toBe(200);
    });

    it('should cache automatic discounts', async () => {
      mockRedis.get.mockResolvedValueOnce(
        JSON.stringify([automaticPercentageDiscount]),
      );
      mockRedis.set.mockResolvedValue(undefined);

      await service.calculateDiscounts(items);

      // Should not query DB for automatic discounts
      expect(mockPrisma.discount.findMany).not.toHaveBeenCalled();
    });

    it('should apply BOGO discount', async () => {
      const bogoDiscount = {
        ...automaticPercentageDiscount,
        id: 3,
        name: 'Buy 1 Get 1',
        type: 'bogo',
        buyQuantity: 1,
        getQuantity: 1,
        value: null,
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([bogoDiscount]);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts([
        { productId: 1, categoryId: 1, quantity: 2, price: 500 },
      ]);

      // BOGO: buy 1 get 1, with 2 items at 500 each, discount = 500 (cheapest in set)
      expect(result.totalDiscount).toBe(500);
    });

    it('should apply cart_total discount with minSpend', async () => {
      const cartTotalDiscount = {
        ...automaticPercentageDiscount,
        id: 4,
        name: 'Spend 1500, Get 200 Off',
        type: 'cart_total',
        value: 200,
        minSpend: 1500,
        valueType: 'fixed',
      };
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.discount.findMany.mockResolvedValue([cartTotalDiscount]);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.calculateDiscounts(items);

      // Cart total = 2000, minSpend = 1500, discount = 200
      expect(result.totalDiscount).toBe(200);
    });
  });

  describe('uploadImage', () => {
    it('should upload image and update discount', async () => {
      const discount = { id: 1, imageKitId: null };
      mockPrisma.discount.findUnique.mockResolvedValue(discount);
      mockStorage.uploadFile.mockResolvedValue({
        url: 'https://cdn.example.com/discounts/img.jpg',
        path: 'discounts/img.jpg',
      });
      mockPrisma.discount.update.mockResolvedValue({
        ...discount,
        image: 'https://cdn.example.com/discounts/img.jpg',
      });

      const result = await service.uploadImage(
        1,
        Buffer.from('test'),
        'test.jpg',
      );

      expect(result.url).toBe('https://cdn.example.com/discounts/img.jpg');
      expect(mockPrisma.discount.update).toHaveBeenCalled();
    });

    it('should delete old image when imageKitId exists', async () => {
      const discount = { id: 1, imageKitId: 'old-kit-id' };
      mockPrisma.discount.findUnique.mockResolvedValue(discount);
      mockStorage.deleteFile.mockResolvedValue(undefined);
      mockStorage.uploadFile.mockResolvedValue({
        url: 'https://cdn.example.com/discounts/new.jpg',
        path: 'discounts/new.jpg',
      });
      mockPrisma.discount.update.mockResolvedValue({ ...discount });

      await service.uploadImage(1, Buffer.from('test'), 'new.jpg');

      expect(mockStorage.deleteFile).toHaveBeenCalledWith('old-kit-id');
    });

    it('should throw NotFoundException when discount not found', async () => {
      mockPrisma.discount.findUnique.mockResolvedValue(null);

      await expect(
        service.uploadImage(999, Buffer.from('test'), 'test.jpg'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
