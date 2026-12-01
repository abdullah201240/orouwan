import { Test, TestingModule } from '@nestjs/testing';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

describe('StockController', () => {
  let controller: StockController;
  let stockService: { [key: string]: jest.Mock };

  beforeEach(async () => {
    stockService = {
      findAll: jest.fn(),
      create: jest.fn(),
      getStats: jest.fn(),
      getLowStock: jest.fn(),
      findById: jest.fn(),
      adjustStock: jest.fn(),
      getMovements: jest.fn(),
      getInventoryValue: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [StockController],
      providers: [{ provide: StockService, useValue: stockService }],
    }).compile();

    controller = module.get<StockController>(StockController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── findAll ──────────────────────────────────────────────────────────

  describe('findAll', () => {
    it('delegates query to stockService', async () => {
      stockService.findAll.mockResolvedValue({ items: [], total: 0 });
      const query = { page: '1', limit: '10' } as any;

      const result = await controller.findAll(query);

      expect(stockService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual({ items: [], total: 0 });
    });
  });

  // ─── create ───────────────────────────────────────────────────────────

  describe('create', () => {
    it('delegates to stockService', async () => {
      stockService.create.mockResolvedValue({ created: true });
      const data = { entries: [] } as any;

      const result = await controller.create(data);

      expect(stockService.create).toHaveBeenCalledWith(data);
    });
  });

  // ─── getStats ─────────────────────────────────────────────────────────

  describe('getStats', () => {
    it('delegates to stockService', async () => {
      stockService.getStats.mockResolvedValue({ total: 100 });

      const result = await controller.getStats();

      expect(result).toEqual({ total: 100 });
    });
  });

  // ─── getLowStock ──────────────────────────────────────────────────────

  describe('getLowStock', () => {
    it('delegates to stockService', async () => {
      stockService.getLowStock.mockResolvedValue([]);

      const result = await controller.getLowStock({});

      expect(result).toEqual([]);
    });
  });

  // ─── findById ─────────────────────────────────────────────────────────

  describe('findById', () => {
    it('delegates to stockService', async () => {
      stockService.findById.mockResolvedValue({ id: 1 });

      const result = await controller.findById(1);

      expect(result).toEqual({ id: 1 });
    });
  });

  // ─── adjustStock ──────────────────────────────────────────────────────

  describe('adjustStock', () => {
    it('extracts userId from req.user', async () => {
      stockService.adjustStock.mockResolvedValue({ adjusted: true });
      const data = { movementType: 'IN', quantity: 10 } as any;
      const req = { user: { id: 'admin-1' } } as any;

      const result = await controller.adjustStock(1, data, req);

      expect(stockService.adjustStock).toHaveBeenCalledWith(1, data, 'admin-1');
      expect(result).toEqual({ adjusted: true });
    });

    it('falls back to system when no user', async () => {
      stockService.adjustStock.mockResolvedValue({ adjusted: true });
      const data = { movementType: 'OUT', quantity: 5 } as any;
      const req = {} as any;

      await controller.adjustStock(1, data, req);

      expect(stockService.adjustStock).toHaveBeenCalledWith(1, data, 'system');
    });
  });

  // ─── getMovements ─────────────────────────────────────────────────────

  describe('getMovements', () => {
    it('delegates to stockService', async () => {
      stockService.getMovements.mockResolvedValue([]);

      const result = await controller.getMovements({ page: '1' });

      expect(result).toEqual([]);
    });
  });

  // ─── getInventoryValue ────────────────────────────────────────────────

  describe('getInventoryValue', () => {
    it('delegates to stockService', async () => {
      stockService.getInventoryValue.mockResolvedValue({ value: 50000 });

      const result = await controller.getInventoryValue();

      expect(result).toEqual({ value: 50000 });
    });
  });

  // ─── bulkAdjust ───────────────────────────────────────────────────────

  describe('bulkAdjust', () => {
    it('processes all adjustments and returns results', async () => {
      stockService.adjustStock
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 })
        .mockRejectedValueOnce(new Error('Not found'));

      const data = {
        adjustments: [
          { id: 1, movementType: 'IN', quantity: 10 },
          { id: 2, movementType: 'OUT', quantity: 5 },
          { id: 3, movementType: 'ADJUST', quantity: 0 },
        ],
      } as any;
      const req = { user: { id: 'admin-1' } } as any;

      const results = await controller.bulkAdjust(data, req);

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({
        id: 1,
        success: true,
        data: { id: 1 },
      });
      expect(results[1]).toEqual({
        id: 2,
        success: true,
        data: { id: 2 },
      });
      expect(results[2]).toEqual({
        id: 3,
        success: false,
        error: 'Not found',
      });
    });

    it('uses system userId when no req.user', async () => {
      stockService.adjustStock.mockResolvedValue({ id: 1 });
      const data = {
        adjustments: [{ id: 1, movementType: 'IN', quantity: 10 }],
      } as any;
      const req = {} as any;

      await controller.bulkAdjust(data, req);

      expect(stockService.adjustStock).toHaveBeenCalledWith(
        1,
        expect.any(Object),
        'system',
      );
    });

    it('handles empty adjustments array', async () => {
      const data = { adjustments: [] } as any;
      const req = { user: { id: 'admin-1' } } as any;

      const results = await controller.bulkAdjust(data, req);

      expect(results).toEqual([]);
      expect(stockService.adjustStock).not.toHaveBeenCalled();
    });
  });

  // ─── auth guards ──────────────────────────────────────────────────────

  describe('auth guards', () => {
    it('protects StockController with class-level JwtAuthGuard', () => {
      const guards = Reflect.getMetadata('__guards__', StockController);
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
    });
  });
});
