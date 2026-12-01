import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { FirstOrderCouponController } from './first-order-coupon.controller';
import { FirstOrderCouponService } from './first-order-coupon.service';

describe('FirstOrderCouponController', () => {
  let controller: FirstOrderCouponController;
  let service: { [key: string]: jest.Mock };

  beforeEach(async () => {
    service = {
      sendFirstOrderCoupon: jest.fn(),
      checkEligibility: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [FirstOrderCouponController],
      providers: [{ provide: FirstOrderCouponService, useValue: service }],
    }).compile();

    controller = module.get<FirstOrderCouponController>(
      FirstOrderCouponController,
    );
  });

  afterEach(() => jest.clearAllMocks());

  // ─── sendCoupon ───────────────────────────────────────────────────────

  describe('sendCoupon', () => {
    it('normalizes email and delegates to service', async () => {
      service.sendFirstOrderCoupon.mockResolvedValue({ sent: true });

      const result = await controller.sendCoupon({
        email: 'USER@Test.COM',
      });

      expect(service.sendFirstOrderCoupon).toHaveBeenCalledWith(
        'user@test.com',
      );
      expect(result).toEqual({ sent: true });
    });

    it('throws BadRequestException for invalid email', async () => {
      await expect(
        controller.sendCoupon({ email: 'not-an-email' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for empty email', async () => {
      await expect(controller.sendCoupon({ email: '' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException for missing @ sign', async () => {
      await expect(
        controller.sendCoupon({ email: 'testtest.com' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── checkEligibility ─────────────────────────────────────────────────

  describe('checkEligibility', () => {
    it('normalizes email and delegates to service', async () => {
      service.checkEligibility.mockResolvedValue({ eligible: true });

      const result = await controller.checkEligibility({
        email: 'Buyer@Shop.COM',
      });

      expect(service.checkEligibility).toHaveBeenCalledWith('buyer@shop.com');
      expect(result).toEqual({ eligible: true });
    });

    it('throws BadRequestException for invalid email', async () => {
      await expect(
        controller.checkEligibility({ email: 'bad' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for empty email', async () => {
      await expect(controller.checkEligibility({ email: '' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
