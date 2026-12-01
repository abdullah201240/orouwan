import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { RedisService } from '../redis/redis.service';

describe('CartController', () => {
  let controller: CartController;
  let cartService: { [key: string]: jest.Mock };
  let redis: { [key: string]: jest.Mock };

  beforeEach(async () => {
    cartService = {
      getCart: jest.fn(),
      addToCart: jest.fn(),
      updateCart: jest.fn(),
      removeFromCart: jest.fn(),
      clearCart: jest.fn(),
    };
    redis = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [
        { provide: CartService, useValue: cartService },
        { provide: RedisService, useValue: redis },
      ],
    }).compile();

    controller = module.get<CartController>(CartController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── getCart ──────────────────────────────────────────────────────────

  describe('getCart', () => {
    it('throws BadRequestException when sessionId is missing', () => {
      expect(() => controller.getCart(undefined as any)).toThrow(
        BadRequestException,
      );
    });

    it('passes userId=undefined for session- prefixed sessionId', async () => {
      cartService.getCart.mockResolvedValue({ items: [] });

      await controller.getCart('session-abc', undefined, undefined);

      expect(cartService.getCart).toHaveBeenCalledWith(
        'session-abc',
        undefined,
        undefined,
        undefined, // userId
      );
    });

    it('passes userId for non-prefixed sessionId', async () => {
      cartService.getCart.mockResolvedValue({ items: [] });

      await controller.getCart('user-123', 'SAVE10', 'test@test.com');

      expect(cartService.getCart).toHaveBeenCalledWith(
        'user-123',
        'SAVE10',
        'test@test.com',
        'user-123', // userId derived
      );
    });
  });

  // ─── addToCart ────────────────────────────────────────────────────────

  describe('addToCart', () => {
    it('throws BadRequestException when sessionId is missing', () => {
      expect(() => controller.addToCart(undefined as any, {} as any)).toThrow(
        BadRequestException,
      );
    });

    it('delegates to cartService', async () => {
      const dto = { items: [{ variantId: 1, quantity: 2 }] } as any;
      cartService.addToCart.mockResolvedValue({ success: true });

      const result = await controller.addToCart('session-1', dto);

      expect(cartService.addToCart).toHaveBeenCalledWith('session-1', dto);
      expect(result).toEqual({ success: true });
    });
  });

  // ─── updateCart ───────────────────────────────────────────────────────

  describe('updateCart', () => {
    it('throws BadRequestException when sessionId is missing', () => {
      expect(() => controller.updateCart(undefined as any, {} as any)).toThrow(
        BadRequestException,
      );
    });

    it('delegates to cartService', async () => {
      const dto = { items: [{ variantId: 1, quantity: 5 }] } as any;
      cartService.updateCart.mockResolvedValue({ updated: true });

      const result = await controller.updateCart('session-1', dto);

      expect(cartService.updateCart).toHaveBeenCalledWith('session-1', dto);
      expect(result).toEqual({ updated: true });
    });
  });

  // ─── removeFromCart ───────────────────────────────────────────────────

  describe('removeFromCart', () => {
    it('throws BadRequestException when sessionId is missing', () => {
      expect(() => controller.removeFromCart(undefined as any, 1)).toThrow(
        BadRequestException,
      );
    });

    it('delegates to cartService', async () => {
      cartService.removeFromCart.mockResolvedValue({ removed: true });

      const result = await controller.removeFromCart('session-1', 42);

      expect(cartService.removeFromCart).toHaveBeenCalledWith('session-1', 42);
      expect(result).toEqual({ removed: true });
    });
  });

  // ─── clearCart ────────────────────────────────────────────────────────

  describe('clearCart', () => {
    it('throws BadRequestException when sessionId is missing', () => {
      expect(() => controller.clearCart(undefined as any)).toThrow(
        BadRequestException,
      );
    });

    it('delegates to cartService', async () => {
      cartService.clearCart.mockResolvedValue({ cleared: true });

      const result = await controller.clearCart('session-1');

      expect(cartService.clearCart).toHaveBeenCalledWith('session-1');
      expect(result).toEqual({ cleared: true });
    });
  });

  // ─── saveGuestEmail ───────────────────────────────────────────────────

  describe('saveGuestEmail', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.saveGuestEmail(undefined as any, {
          email: 'test@test.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when email is missing', async () => {
      await expect(
        controller.saveGuestEmail('session-1', { email: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('stores email in Redis with 7-day TTL', async () => {
      const result = await controller.saveGuestEmail('session-1', {
        email: 'guest@test.com',
        name: 'Guest',
      });

      expect(redis.set).toHaveBeenCalledWith(
        'checkout-email:session-1',
        JSON.stringify({ email: 'guest@test.com', name: 'Guest' }),
        7 * 24 * 60 * 60,
      );
      expect(result).toEqual({ message: 'Email saved successfully' });
    });
  });

  // ─── saveCheckoutSession ──────────────────────────────────────────────

  describe('saveCheckoutSession', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.saveCheckoutSession(undefined as any, {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('stores session in Redis with updatedAt timestamp', async () => {
      const body = { step: 'shipping', cartTotal: 100 };

      const result = await controller.saveCheckoutSession('session-1', body);

      expect(redis.set).toHaveBeenCalledWith(
        'checkout-session:session-1',
        expect.stringContaining('"step":"shipping"'),
        7 * 24 * 60 * 60,
      );
      // Verify updatedAt is added
      const storedData = JSON.parse(redis.set.mock.calls[0][1]);
      expect(storedData).toHaveProperty('updatedAt');
      expect(storedData.step).toBe('shipping');
      expect(result).toEqual({ success: true });
    });
  });
});
