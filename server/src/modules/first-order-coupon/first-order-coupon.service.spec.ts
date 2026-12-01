import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { FirstOrderCouponService } from './first-order-coupon.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';

describe('FirstOrderCouponService', () => {
  let service: FirstOrderCouponService;

  const mockPrisma = {
    order: {
      count: jest.fn(),
    },
    discount: {
      findFirst: jest.fn(),
    },
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockEmailQueue = {
    add: jest.fn(),
  };

  const mockCoupon = {
    id: 1,
    code: 'FIRSTORDER',
    name: 'First Order Discount',
    value: 10,
    type: 'first_order',
    valueType: 'percentage',
    isActive: true,
    isFirstOrderOnly: true,
    startDate: null,
    endDate: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FirstOrderCouponService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        {
          provide: 'BullQueue_email-queue',
          useValue: mockEmailQueue,
        },
      ],
    }).compile();

    service = module.get<FirstOrderCouponService>(FirstOrderCouponService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('hasExistingOrders', () => {
    it('should return true when email has orders', async () => {
      mockPrisma.order.count.mockResolvedValue(3);

      const result = await service.hasExistingOrders('customer@example.com');

      expect(result).toBe(true);
      expect(mockPrisma.order.count).toHaveBeenCalledWith({
        where: {
          customerEmail: {
            equals: 'customer@example.com',
            mode: 'insensitive',
          },
        },
      });
    });

    it('should return false when email has no orders', async () => {
      mockPrisma.order.count.mockResolvedValue(0);

      const result = await service.hasExistingOrders('new@example.com');

      expect(result).toBe(false);
    });
  });

  describe('getFirstOrderCoupon', () => {
    it('should return active first-order coupon', async () => {
      mockPrisma.discount.findFirst.mockResolvedValue(mockCoupon);

      const result = await service.getFirstOrderCoupon();

      expect(result).toEqual({
        code: 'FIRSTORDER',
        name: 'First Order Discount',
        value: 10,
        type: 'first_order',
        valueType: 'percentage',
      });
    });

    it('should return null when no active coupon', async () => {
      mockPrisma.discount.findFirst.mockResolvedValue(null);

      const result = await service.getFirstOrderCoupon();

      expect(result).toBeNull();
    });
  });

  describe('sendFirstOrderCoupon', () => {
    it('should send coupon to eligible customer', async () => {
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.discount.findFirst.mockResolvedValue(mockCoupon);
      mockEmailQueue.add.mockResolvedValue({ id: 'job-1' });

      const result = await service.sendFirstOrderCoupon('new@example.com');

      expect(result.success).toBe(true);
      expect(result.couponCode).toBe('FIRSTORDER');
      expect(mockEmailQueue.add).toHaveBeenCalledWith(
        'first-order-coupon',
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'new@example.com',
            couponCode: 'FIRSTORDER',
          }),
        }),
      );
    });

    it('should throw BadRequestException when email has existing orders', async () => {
      mockPrisma.order.count.mockResolvedValue(2);

      await expect(
        service.sendFirstOrderCoupon('returning@example.com'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when no active coupon', async () => {
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.discount.findFirst.mockResolvedValue(null);

      await expect(
        service.sendFirstOrderCoupon('new@example.com'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('checkEligibility', () => {
    it('should return eligible when no orders and coupon exists', async () => {
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.discount.findFirst.mockResolvedValue(mockCoupon);

      const result = await service.checkEligibility('new@example.com');

      expect(result).toEqual({ eligible: true });
    });

    it('should return not eligible when email has orders', async () => {
      mockPrisma.order.count.mockResolvedValue(1);

      const result = await service.checkEligibility('returning@example.com');

      expect(result).toEqual({
        eligible: false,
        reason: 'This offer is only available for first-time customers.',
      });
    });

    it('should return not eligible when no coupon available', async () => {
      mockPrisma.order.count.mockResolvedValue(0);
      mockPrisma.discount.findFirst.mockResolvedValue(null);

      const result = await service.checkEligibility('new@example.com');

      expect(result).toEqual({
        eligible: false,
        reason: 'No active first-order coupon available at the moment.',
      });
    });
  });
});
