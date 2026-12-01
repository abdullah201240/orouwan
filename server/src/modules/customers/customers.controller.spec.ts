import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { BetterAuthGuard } from '../../common/guards/better-auth.guard';

describe('CustomersController', () => {
  let controller: CustomersController;
  let customersService: { [key: string]: jest.Mock };

  beforeEach(async () => {
    customersService = {
      getCustomerStats: jest.fn(),
      getCustomers: jest.fn(),
      getActiveCarts: jest.fn(),
      getActiveCheckouts: jest.fn(),
      getCustomerById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [{ provide: CustomersService, useValue: customersService }],
    })
      .overrideGuard(BetterAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<CustomersController>(CustomersController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── getCustomerStats ─────────────────────────────────────────────────

  describe('getCustomerStats', () => {
    it('delegates to customersService', async () => {
      customersService.getCustomerStats.mockResolvedValue({ total: 100 });

      const result = await controller.getCustomerStats();

      expect(customersService.getCustomerStats).toHaveBeenCalled();
      expect(result).toEqual({ total: 100 });
    });
  });

  // ─── getCustomers ─────────────────────────────────────────────────────

  describe('getCustomers', () => {
    it('builds query with default pagination', async () => {
      customersService.getCustomers.mockResolvedValue({ customers: [] });

      await controller.getCustomers();

      expect(customersService.getCustomers).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        search: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        verified: undefined,
      });
    });

    it('parses pagination params', async () => {
      customersService.getCustomers.mockResolvedValue({ customers: [] });

      await controller.getCustomers('3', '50', 'john', 'name', 'asc', 'true');

      expect(customersService.getCustomers).toHaveBeenCalledWith({
        page: 3,
        limit: 50,
        search: 'john',
        sortBy: 'name',
        sortOrder: 'asc',
        verified: 'true',
      });
    });
  });

  // ─── getActiveCarts ───────────────────────────────────────────────────

  describe('getActiveCarts', () => {
    it('delegates to customersService', async () => {
      customersService.getActiveCarts.mockResolvedValue([]);

      const result = await controller.getActiveCarts();

      expect(result).toEqual([]);
    });
  });

  // ─── getActiveCheckouts ───────────────────────────────────────────────

  describe('getActiveCheckouts', () => {
    it('delegates to customersService', async () => {
      customersService.getActiveCheckouts.mockResolvedValue([]);

      const result = await controller.getActiveCheckouts();

      expect(result).toEqual([]);
    });
  });

  // ─── getCustomerById ──────────────────────────────────────────────────

  describe('getCustomerById', () => {
    it('returns customer when found', async () => {
      customersService.getCustomerById.mockResolvedValue({ id: 'u1' });

      const result = await controller.getCustomerById('u1');

      expect(customersService.getCustomerById).toHaveBeenCalledWith('u1');
      expect(result).toEqual({ id: 'u1' });
    });

    it('throws NotFoundException when customer not found', async () => {
      customersService.getCustomerById.mockResolvedValue(null);

      await expect(controller.getCustomerById('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
