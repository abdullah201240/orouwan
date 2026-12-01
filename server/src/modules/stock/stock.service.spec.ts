import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { StockService } from './stock.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('StockService', () => {
  let service: StockService;

  const mockPrisma = {
    inventoryItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    productVariant: {
      findMany: jest.fn(),
    },
    stockMovement: {
      findMany: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidateStockCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockNotifications = {
    create: jest.fn().mockResolvedValue({}),
  };

  const mockInventoryItem = {
    id: 1,
    sku: 'PRD-CLR-M',
    stock: 50,
    buyingPrice: 500,
    variantId: 10,
    size: 'M',
    variant: {
      id: 10,
      productId: 100,
      color: { id: 5, name: 'Red', hexCode: '#FF0000' },
      product: {
        id: 100,
        name: 'T-Shirt',
        category: { id: 1, name: 'Clothing' },
      },
    },
    stockMovements: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StockService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<StockService>(StockService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('findAll', () => {
    it('should return paginated stock items', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([mockInventoryItem]);
      mockPrisma.inventoryItem.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.stockItems).toHaveLength(1);
      expect(result.stockItems[0].sku).toBe('PRD-CLR-M');
      expect(result.stockItems[0].productName).toBe('T-Shirt');
      expect(result.stockItems[0].status).toBe('in-stock');
      expect(result.total).toBe(1);
    });

    it('should apply status filter for in-stock', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);

      await service.findAll({ status: 'in-stock', page: 1, limit: 10 } as any);

      expect(mockPrisma.inventoryItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ stock: { gt: 10 } }),
        }),
      );
    });

    it('should apply status filter for low-stock', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);

      await service.findAll({ status: 'low-stock', page: 1, limit: 10 } as any);

      expect(mockPrisma.inventoryItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ stock: { gt: 0, lte: 10 } }),
        }),
      );
    });

    it('should apply status filter for out-of-stock', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);

      await service.findAll({
        status: 'out-of-stock',
        page: 1,
        limit: 10,
      } as any);

      expect(mockPrisma.inventoryItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ stock: { lte: 0 } }),
        }),
      );
    });
  });

  describe('create', () => {
    it('should return empty when no entries provided', async () => {
      const result = await service.create({ entries: [] });

      expect(result).toEqual({ items: [], total: 0 });
    });

    it('should process bulk stock entries in transaction', async () => {
      const entries = [
        { variantId: 10, size: 'M', quantity: 20, buyingPrice: 500 },
      ];

      mockPrisma.inventoryItem.findMany
        .mockResolvedValueOnce([]) // existing items
        .mockResolvedValueOnce([]); // existing SKUs
      mockPrisma.productVariant.findMany.mockResolvedValue([
        { id: 10, product: { name: 'Shirt' }, color: { name: 'Red' } },
      ]);

      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          inventoryItem: {
            update: jest.fn(),
            create: jest.fn().mockResolvedValue({
              ...mockInventoryItem,
              stock: 20,
            }),
          },
          stockMovement: {
            create: jest.fn().mockResolvedValue({}),
          },
        });
      });

      const result = await service.create({
        entries,
        notes: 'Initial stock',
      });

      expect(result.total).toBe(1);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockCacheInvalidation.invalidateStockCache).toHaveBeenCalled();
    });

    it('should use atomic increment when updating existing stock item in create', async () => {
      const entries = [
        { variantId: 10, size: 'M', quantity: 15, buyingPrice: 500 },
      ];

      mockPrisma.inventoryItem.findMany
        .mockResolvedValueOnce([{ ...mockInventoryItem, id: 1, stock: 50 }]) // existing items
        .mockResolvedValueOnce([{ sku: 'PRD-CLR-M' }]); // existing SKUs
      mockPrisma.productVariant.findMany.mockResolvedValue([
        { id: 10, product: { name: 'Shirt' }, color: { name: 'Red' } },
      ]);

      const txUpdate = jest.fn().mockResolvedValue({
        ...mockInventoryItem,
        stock: 65,
      });
      const txMovementCreate = jest.fn().mockResolvedValue({});
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: { update: txUpdate, create: jest.fn() },
          stockMovement: { create: txMovementCreate },
        }),
      );

      await service.create({ entries, notes: 'Restock' });

      expect(txUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: { stock: { increment: 15 } },
        }),
      );
      expect(txMovementCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            previousQuantity: 50,
            newQuantity: 65,
            quantity: 15,
          }),
        }),
      );
    });
  });

  describe('getStats', () => {
    it('should return cached stats', async () => {
      const cachedStats = {
        totalItems: 100,
        inStockItems: 80,
        lowStockItems: 15,
        outOfStockItems: 5,
        totalStock: 5000,
        totalValue: 250000,
      };
      mockRedis.get.mockResolvedValue(JSON.stringify(cachedStats));

      const result = await service.getStats();

      expect(result).toEqual(cachedStats);
    });

    it('should compute exact totalValue as SUM(stock * COALESCE(buying_price, 0)) from database when not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.inventoryItem.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(80) // in-stock
        .mockResolvedValueOnce(15) // low-stock
        .mockResolvedValueOnce(5); // out-of-stock
      mockPrisma.inventoryItem.aggregate.mockResolvedValueOnce({
        _sum: { stock: 5000 },
      });
      mockPrisma.$queryRaw.mockResolvedValueOnce([{ totalValue: '123456.50' }]);

      const result = await service.getStats();

      expect(result.totalItems).toBe(100);
      expect(result.totalStock).toBe(5000);
      expect(result.totalValue).toBe(123456.5);
      expect(mockPrisma.$queryRaw).toHaveBeenCalled();
      expect(mockRedis.set).toHaveBeenCalled();
    });
  });

  describe('getLowStock', () => {
    it('should return low stock items', async () => {
      const lowStockItem = { ...mockInventoryItem, stock: 5 };
      mockPrisma.inventoryItem.findMany.mockResolvedValue([lowStockItem]);
      mockPrisma.inventoryItem.count.mockResolvedValue(1);

      const result = await service.getLowStock({ page: 1, limit: 10 });

      expect(result.stockItems).toHaveLength(1);
      expect(result.stockItems[0].status).toBe('low-stock');
    });
  });

  describe('findById', () => {
    it('should return a stock item by id', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(mockInventoryItem);

      const result = await service.findById(1);

      expect(result.id).toBe(1);
      expect(result.sku).toBe('PRD-CLR-M');
      expect(result.productName).toBe('T-Shirt');
      expect(result.status).toBe('in-stock');
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.inventoryItem.findUnique.mockResolvedValue(null);

      await expect(service.findById(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('adjustStock', () => {
    it('should add stock atomically with IN movement', async () => {
      const updated = { ...mockInventoryItem, stock: 70 };
      const txUpdate = jest.fn().mockResolvedValue(updated);
      const txMovementCreate = jest.fn().mockResolvedValue({});
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: {
            findUnique: jest.fn().mockResolvedValue(mockInventoryItem),
            update: txUpdate,
          },
          stockMovement: { create: txMovementCreate },
        }),
      );

      const result = await service.adjustStock(
        1,
        { movementType: 'IN', quantity: 20, reason: 'Restock' } as any,
        'user-1',
      );

      expect(result.stock).toBe(70);
      expect(txUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { increment: 20 } },
      });
      expect(mockCacheInvalidation.invalidateStockCache).toHaveBeenCalled();
    });

    it('should reduce stock atomically with OUT movement', async () => {
      const updated = { ...mockInventoryItem, stock: 30 };
      const txUpdate = jest.fn().mockResolvedValue(updated);
      const txMovementCreate = jest.fn().mockResolvedValue({});
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: {
            findUnique: jest.fn().mockResolvedValue(mockInventoryItem),
            update: txUpdate,
          },
          stockMovement: { create: txMovementCreate },
        }),
      );

      const result = await service.adjustStock(
        1,
        { movementType: 'OUT', quantity: 20, reason: 'Damaged' } as any,
        'user-1',
      );

      expect(result.stock).toBe(30);
      expect(txUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: { decrement: 20 } },
      });
    });

    it('should set stock with ADJUST movement', async () => {
      const updated = { ...mockInventoryItem, stock: 100 };
      const txUpdate = jest.fn().mockResolvedValue(updated);
      const txMovementCreate = jest.fn().mockResolvedValue({});
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: {
            findUnique: jest.fn().mockResolvedValue(mockInventoryItem),
            update: txUpdate,
          },
          stockMovement: { create: txMovementCreate },
        }),
      );

      const result = await service.adjustStock(
        1,
        { movementType: 'ADJUST', quantity: 100, reason: 'Audit' } as any,
        'user-1',
      );

      expect(result.stock).toBe(100);
      expect(txUpdate).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { stock: 100 },
      });
    });

    it('should throw NotFoundException when stock item not found', async () => {
      mockPrisma.$transaction.mockImplementation((fn: any) =>
        fn({
          inventoryItem: {
            findUnique: jest.fn().mockResolvedValue(null),
            update: jest.fn(),
          },
          stockMovement: { create: jest.fn() },
        }),
      );

      await expect(
        service.adjustStock(
          999,
          { movementType: 'IN', quantity: 10 } as any,
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getMovements', () => {
    it('should return paginated stock movements', async () => {
      const movements = [
        {
          id: 1,
          movementType: 'IN',
          quantity: 20,
          previousQuantity: 50,
          newQuantity: 70,
          reason: 'Restock',
          timestamp: new Date(),
          reference: 'PO-001',
          stock: {
            sku: 'PRD-CLR-M',
            variant: { product: { name: 'T-Shirt' } },
          },
        },
      ];
      mockPrisma.stockMovement.findMany.mockResolvedValue(movements);
      mockPrisma.stockMovement.count.mockResolvedValue(1);

      const result = await service.getMovements({ page: '1', limit: '20' });

      expect(result.movements).toHaveLength(1);
      expect(result.movements[0].movementType).toBe('IN');
      expect(result.total).toBe(1);
    });
  });

  describe('getInventoryValue', () => {
    it('should return total inventory value with category breakdown', async () => {
      mockPrisma.inventoryItem.findMany.mockResolvedValue([mockInventoryItem]);

      const result = await service.getInventoryValue();

      expect(result.totalValue).toBe(25000); // 500 * 50
      expect(result.totalQuantity).toBe(50);
      expect(result.totalItems).toBe(1);
      expect(result.categoryBreakdown['Clothing']).toBeDefined();
      expect(result.categoryBreakdown['Clothing'].value).toBe(25000);
    });
  });
});
