import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';

// Mock the auth module used by the controller
jest.mock('../../lib/auth', () => ({
  auth: {
    api: {
      getSession: jest.fn(),
    },
  },
}));

import { auth } from '../../lib/auth';

const mockGetSession = auth.api.getSession as unknown as jest.Mock;

describe('OrdersController', () => {
  let controller: OrdersController;
  let ordersService: { [key: string]: jest.Mock };
  let jwtService: { verifyAsync: jest.Mock };
  let authService: { isTokenBlacklisted: jest.Mock; validateUser: jest.Mock };

  beforeEach(async () => {
    ordersService = {
      createOrder: jest.fn(),
      trackOrder: jest.fn(),
      getOrderById: jest.fn(),
      getUserOrders: jest.fn(),
      getGuestOrders: jest.fn(),
      getAllOrders: jest.fn(),
      getOrderStats: jest.fn(),
      updateOrderStatus: jest.fn(),
      assignDeliveryAgent: jest.fn(),
      editOrder: jest.fn(),
    };
    jwtService = {
      verifyAsync: jest.fn(),
    };
    authService = {
      isTokenBlacklisted: jest.fn().mockResolvedValue(false),
      validateUser: jest.fn().mockResolvedValue({ id: 'emp-1', email: 'admin@orouwan.com' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        { provide: OrdersService, useValue: ordersService },
        { provide: JwtService, useValue: jwtService },
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
    mockGetSession.mockReset();
  });

  afterEach(() => jest.clearAllMocks());

  // ─── createOrder ──────────────────────────────────────────────────────

  describe('createOrder', () => {
    it('resolves userId from Better Auth session', async () => {
      mockGetSession.mockResolvedValue({ user: { id: 'user-1' } });
      ordersService.createOrder.mockResolvedValue({ id: 1 });
      const dto = { items: [] } as any;
      const req = {
        ip: '127.0.0.1',
        headers: { cookie: 'session=abc', 'user-agent': 'Chrome' },
      } as any;

      await controller.createOrder(dto, req, 'session-xyz');

      expect(ordersService.createOrder).toHaveBeenCalledWith(
        dto,
        'session-xyz',
        'user-1',
        '127.0.0.1',
        'Chrome',
      );
    });

    it('does NOT resolve userId from non-prefixed x-session-id when auth fails', async () => {
      mockGetSession.mockRejectedValue(new Error('no session'));
      ordersService.createOrder.mockResolvedValue({ id: 1 });
      const dto = { items: [] } as any;
      const req = {
        ip: '127.0.0.1',
        headers: { 'user-agent': 'Chrome' },
      } as any;

      await controller.createOrder(dto, req, 'user-42');

      expect(ordersService.createOrder).toHaveBeenCalledWith(
        dto,
        undefined,
        undefined,
        '127.0.0.1',
        'Chrome',
      );
    });

    it('treats as guest when auth fails and sessionId starts with session-', async () => {
      mockGetSession.mockRejectedValue(new Error('no session'));
      ordersService.createOrder.mockResolvedValue({ id: 1 });
      const dto = { items: [] } as any;
      const req = {
        ip: '127.0.0.1',
        headers: { 'user-agent': 'Chrome' },
      } as any;

      await controller.createOrder(dto, req, 'session-abc');

      expect(ordersService.createOrder).toHaveBeenCalledWith(
        dto,
        'session-abc',
        undefined,
        '127.0.0.1',
        'Chrome',
      );
    });

    it('treats as guest when no sessionId provided', async () => {
      mockGetSession.mockRejectedValue(new Error('no session'));
      ordersService.createOrder.mockResolvedValue({ id: 1 });
      const dto = { items: [] } as any;
      const req = {
        ip: '127.0.0.1',
        headers: { 'user-agent': 'Chrome' },
      } as any;

      await controller.createOrder(dto, req, undefined);

      expect(ordersService.createOrder).toHaveBeenCalledWith(
        dto,
        undefined,
        undefined,
        '127.0.0.1',
        'Chrome',
      );
    });
  });

  // ─── trackOrder ───────────────────────────────────────────────────────

  describe('trackOrder', () => {
    it('delegates to ordersService with email', async () => {
      ordersService.trackOrder.mockResolvedValue({ order: {} });

      const result = await controller.trackOrder(
        'ORD-001',
        'user@test.com',
        undefined,
      );

      expect(ordersService.trackOrder).toHaveBeenCalledWith(
        'ORD-001',
        'user@test.com',
        undefined,
      );
      expect(result).toEqual({ order: {} });
    });

    it('delegates to ordersService with phone', async () => {
      ordersService.trackOrder.mockResolvedValue({ order: {} });

      const result = await controller.trackOrder(
        'ORD-001',
        undefined,
        '01700000000',
      );

      expect(ordersService.trackOrder).toHaveBeenCalledWith(
        'ORD-001',
        undefined,
        '01700000000',
      );
      expect(result).toEqual({ order: {} });
    });
  });

  // ─── getOrder ─────────────────────────────────────────────────────────

  describe('getOrder', () => {
    it('resolves userId from auth session and passes isAdmin=false', async () => {
      mockGetSession.mockResolvedValue({ user: { id: 'user-1' } });
      ordersService.getOrderById.mockResolvedValue({ id: 1 });
      const req = { headers: {} } as any;

      await controller.getOrder(1, req, 'session-abc');

      expect(ordersService.getOrderById).toHaveBeenCalledWith(
        1,
        'user-1',
        'session-abc',
        false,
      );
    });

    it('does NOT resolve userId from non-prefixed x-session-id when no auth session', async () => {
      mockGetSession.mockRejectedValue(new Error('no'));
      ordersService.getOrderById.mockResolvedValue({ id: 1 });
      const req = { headers: {} } as any;

      await controller.getOrder(1, req, 'user-5');

      expect(ordersService.getOrderById).toHaveBeenCalledWith(
        1,
        undefined,
        undefined,
        false,
      );
    });

    it('allows verified admin JWT cookie and passes isAdmin=true', async () => {
      jwtService.verifyAsync.mockResolvedValue({ sub: 'emp-1', jti: 'jti-1' });
      ordersService.getOrderById.mockResolvedValue({ id: 1, productCost: 500 });
      const req = {
        cookies: { access_token: 'valid-admin-jwt' },
        headers: {},
      } as any;

      const result = await controller.getOrder(1, req, undefined);

      expect(jwtService.verifyAsync).toHaveBeenCalledWith('valid-admin-jwt');
      expect(ordersService.getOrderById).toHaveBeenCalledWith(
        1,
        undefined,
        undefined,
        true,
      );
      expect(result).toEqual({ id: 1, productCost: 500 });
    });
  });

  // ─── getUserOrders ────────────────────────────────────────────────────

  describe('getUserOrders', () => {
    it('returns empty result when no session', async () => {
      mockGetSession.mockResolvedValue(null);
      const req = { headers: {} } as any;

      const result = await controller.getUserOrders(req);

      expect(result).toEqual({
        orders: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });
    });

    it('returns user orders with pagination', async () => {
      mockGetSession.mockResolvedValue({ user: { id: 'user-1' } });
      ordersService.getUserOrders.mockResolvedValue({ orders: [], total: 0 });
      const req = { headers: {} } as any;

      const result = await controller.getUserOrders(req, '2', '10');

      expect(ordersService.getUserOrders).toHaveBeenCalledWith('user-1', 2, 10);
      expect(result).toEqual({ orders: [], total: 0 });
    });

    it('returns empty result when auth throws', async () => {
      mockGetSession.mockRejectedValue(new Error('auth error'));
      const req = { headers: {} } as any;

      const result = await controller.getUserOrders(req);

      expect(result).toEqual({
        orders: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });
    });
  });

  // ─── getGuestOrders ───────────────────────────────────────────────────

  describe('getGuestOrders', () => {
    it('passes sessionId with parsed pagination', async () => {
      ordersService.getGuestOrders.mockResolvedValue({ orders: [] });

      await controller.getGuestOrders(
        'session-abc',
        '3',
        '15',
        { headers: {} } as never,
        'session-abc',
      );

      expect(ordersService.getGuestOrders).toHaveBeenCalledWith(
        'session-abc',
        3,
        15,
      );
    });

    it('uses default pagination when not provided', async () => {
      ordersService.getGuestOrders.mockResolvedValue({ orders: [] });

      await controller.getGuestOrders(
        'session-abc',
        undefined,
        undefined,
        { headers: {} } as never,
        'session-abc',
      );

      expect(ordersService.getGuestOrders).toHaveBeenCalledWith(
        'session-abc',
        1,
        20,
      );
    });
  });

  // ─── getAllOrders ─────────────────────────────────────────────────────

  describe('getAllOrders', () => {
    it('passes all query params with defaults', async () => {
      ordersService.getAllOrders.mockResolvedValue({ orders: [] });

      await controller.getAllOrders(
        '2',
        '50',
        'pending',
        'test',
        '2024-01-01',
        '2024-12-31',
        undefined,
        undefined,
        undefined,
        'cursor-xyz',
      );

      expect(ordersService.getAllOrders).toHaveBeenCalledWith({
        page: 2,
        limit: 50,
        status: 'pending',
        search: 'test',
        fromDate: '2024-01-01',
        toDate: '2024-12-31',
        paymentStatus: undefined,
        paymentMethod: undefined,
        excludeStatus: undefined,
        cursor: 'cursor-xyz',
      });
    });

    it('uses default page and limit', async () => {
      ordersService.getAllOrders.mockResolvedValue({ orders: [] });

      await controller.getAllOrders();

      expect(ordersService.getAllOrders).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        status: undefined,
        search: undefined,
        fromDate: undefined,
        toDate: undefined,
        paymentStatus: undefined,
        paymentMethod: undefined,
        excludeStatus: undefined,
        cursor: undefined,
      });
    });
  });

  // ─── getOrderStats ────────────────────────────────────────────────────

  describe('getOrderStats', () => {
    it('delegates to ordersService', async () => {
      ordersService.getOrderStats.mockResolvedValue({ total: 100 });

      const result = await controller.getOrderStats();

      expect(ordersService.getOrderStats).toHaveBeenCalled();
      expect(result).toEqual({ total: 100 });
    });
  });

  // ─── updateOrderStatus ────────────────────────────────────────────────

  describe('updateOrderStatus', () => {
    it('delegates to ordersService', async () => {
      ordersService.updateOrderStatus.mockResolvedValue({ id: 1 });
      const dto = { status: 'delivered' } as any;

      const result = await controller.updateOrderStatus(1, dto);

      expect(ordersService.updateOrderStatus).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── assignDeliveryAgent ──────────────────────────────────────────────

  describe('assignDeliveryAgent', () => {
    it('delegates to ordersService', async () => {
      ordersService.assignDeliveryAgent.mockResolvedValue({ id: 1 });

      const result = await controller.assignDeliveryAgent(1, {
        deliveryAgentId: 5,
      } as any);

      expect(ordersService.assignDeliveryAgent).toHaveBeenCalledWith(1, 5);
      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── editOrder ────────────────────────────────────────────────────────

  describe('editOrder', () => {
    it('delegates to ordersService', async () => {
      ordersService.editOrder.mockResolvedValue({ id: 1 });
      const dto = { items: [] } as any;

      const result = await controller.editOrder(1, dto);

      expect(ordersService.editOrder).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── auth guards ──────────────────────────────────────────────────────

  describe('auth guards', () => {
    it.each([
      'getAllOrders',
      'getOrderStats',
      'updateOrderStatus',
      'assignDeliveryAgent',
      'editOrder',
    ] as const)('protects admin route %s with JwtAuthGuard', (method) => {
      const guards = Reflect.getMetadata(
        '__guards__',
        OrdersController.prototype[method],
      );
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
    });

    it.each([
      'createOrder',
      'trackOrder',
      'getOrder',
      'getGuestOrders',
    ] as const)('keeps storefront route %s unguarded by JwtAuthGuard', (method) => {
      const guards = Reflect.getMetadata(
        '__guards__',
        OrdersController.prototype[method],
      );
      expect(guards ?? []).not.toContain(JwtAuthGuard);
    });
  });
});
