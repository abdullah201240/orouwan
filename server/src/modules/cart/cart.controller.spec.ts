import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { RedisService } from '../redis/redis.service';

jest.mock('../../lib/auth', () => ({
  auth: {
    api: {
      getSession: jest.fn(),
    },
  },
}));

import { auth } from '../../lib/auth';

const mockGetSession = auth.api.getSession as unknown as jest.Mock;

describe('CartController', () => {
  let controller: CartController;
  let cartService: { [key: string]: jest.Mock };
  let redis: { [key: string]: jest.Mock };
  const guestReq = { headers: {} } as any;

  beforeEach(async () => {
    cartService = {
      getCart: jest.fn(),
      addToCart: jest.fn(),
      updateCart: jest.fn(),
      removeFromCart: jest.fn(),
      clearCart: jest.fn(),
      mergeCart: jest.fn(),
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
    mockGetSession.mockReset();
    mockGetSession.mockResolvedValue(null);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── getCart ──────────────────────────────────────────────────────────

  describe('getCart', () => {
    it('throws BadRequestException when sessionId is missing and no auth session', async () => {
      await expect(controller.getCart(guestReq, undefined as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('passes userId=undefined for session- prefixed sessionId', async () => {
      cartService.getCart.mockResolvedValue({ items: [] });

      await controller.getCart(guestReq, 'session-abc', undefined, undefined);

      expect(cartService.getCart).toHaveBeenCalledWith(
        'session-abc',
        undefined,
        undefined,
        undefined,
      );
    });

    it('rejects non-prefixed x-session-id when there is no verified Better Auth session', async () => {
      mockGetSession.mockResolvedValue(null);

      await expect(
        controller.getCart(guestReq, 'user-123', 'SAVE10', 'test@test.com'),
      ).rejects.toThrow(UnauthorizedException);
      expect(cartService.getCart).not.toHaveBeenCalled();
    });

    it('resolves userId strictly from verified Better Auth session', async () => {
      mockGetSession.mockResolvedValue({ user: { id: 'verified-user-1' } });
      cartService.getCart.mockResolvedValue({ items: [] });

      await controller.getCart(guestReq, 'spoofed-user-999', 'SAVE10', 'test@test.com');

      expect(cartService.getCart).toHaveBeenCalledWith(
        'verified-user-1',
        'SAVE10',
        'test@test.com',
        'verified-user-1',
      );
    });
  });

  // ─── addToCart ────────────────────────────────────────────────────────

  describe('addToCart', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.addToCart(guestReq, undefined as any, {} as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-prefixed x-session-id without verified session', async () => {
      await expect(
        controller.addToCart(guestReq, 'victim-user-id', { items: [] } as any),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('delegates to cartService for guest session-', async () => {
      const dto = { items: [{ variantId: 1, quantity: 2 }] } as any;
      cartService.addToCart.mockResolvedValue({ success: true });

      const result = await controller.addToCart(guestReq, 'session-1', dto);

      expect(cartService.addToCart).toHaveBeenCalledWith('session-1', dto);
      expect(result).toEqual({ success: true });
    });
  });

  // ─── updateCart ───────────────────────────────────────────────────────

  describe('updateCart', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.updateCart(guestReq, undefined as any, {} as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('delegates to cartService', async () => {
      const dto = { items: [{ variantId: 1, quantity: 5 }] } as any;
      cartService.updateCart.mockResolvedValue({ updated: true });

      const result = await controller.updateCart(guestReq, 'session-1', dto);

      expect(cartService.updateCart).toHaveBeenCalledWith('session-1', dto);
      expect(result).toEqual({ updated: true });
    });
  });

  // ─── removeFromCart ───────────────────────────────────────────────────

  describe('removeFromCart', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.removeFromCart(guestReq, undefined as any, 1),
      ).rejects.toThrow(BadRequestException);
    });

    it('delegates to cartService', async () => {
      cartService.removeFromCart.mockResolvedValue({ removed: true });

      const result = await controller.removeFromCart(guestReq, 'session-1', 42);

      expect(cartService.removeFromCart).toHaveBeenCalledWith('session-1', 42);
      expect(result).toEqual({ removed: true });
    });
  });

  // ─── clearCart ────────────────────────────────────────────────────────

  describe('clearCart', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.clearCart(guestReq, undefined as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('delegates to cartService', async () => {
      cartService.clearCart.mockResolvedValue({ cleared: true });

      const result = await controller.clearCart(guestReq, 'session-1');

      expect(cartService.clearCart).toHaveBeenCalledWith('session-1');
      expect(result).toEqual({ cleared: true });
    });
  });

  // ─── saveGuestEmail ───────────────────────────────────────────────────

  describe('saveGuestEmail', () => {
    it('throws BadRequestException when sessionId is missing', async () => {
      await expect(
        controller.saveGuestEmail(guestReq, undefined as any, {
          email: 'test@test.com',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException when email is missing', async () => {
      await expect(
        controller.saveGuestEmail(guestReq, 'session-1', { email: '' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('stores email in Redis with 7-day TTL', async () => {
      const result = await controller.saveGuestEmail(guestReq, 'session-1', {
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
        controller.saveCheckoutSession(guestReq, undefined as any, {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('stores session in Redis with updatedAt timestamp', async () => {
      const body = { step: 'shipping', cartTotal: 100 };

      const result = await controller.saveCheckoutSession(guestReq, 'session-1', body);

      expect(redis.set).toHaveBeenCalledWith(
        'checkout-session:session-1',
        expect.stringContaining('"step":"shipping"'),
        7 * 24 * 60 * 60,
      );
      const storedData = JSON.parse(redis.set.mock.calls[0][1]);
      expect(storedData).toHaveProperty('updatedAt');
      expect(storedData.step).toBe('shipping');
      expect(result).toEqual({ success: true });
    });
  });

  // ─── mergeCart ────────────────────────────────────────────────────────

  describe('mergeCart', () => {
    it('rejects mergeCart when no verified Better Auth session exists', async () => {
      mockGetSession.mockResolvedValue(null);

      await expect(
        controller.mergeCart(guestReq, 'victim-user-id', {
          guestSessionId: 'session-guest-1',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(cartService.mergeCart).not.toHaveBeenCalled();
    });

    it('merges guest cart into verified Better Auth user id', async () => {
      mockGetSession.mockResolvedValue({ user: { id: 'verified-user-1' } });
      cartService.mergeCart.mockResolvedValue({ merged: true });

      const result = await controller.mergeCart(guestReq, 'spoofed-id', {
        guestSessionId: 'session-guest-1',
      });

      expect(cartService.mergeCart).toHaveBeenCalledWith(
        'session-guest-1',
        'verified-user-1',
      );
      expect(result).toEqual({ merged: true });
    });
  });
});
