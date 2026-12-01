import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { TrashService } from './trash.service';
import { PrismaService } from '../../config/prisma.service';

describe('TrashService', () => {
  let service: TrashService;

  const mockPrisma = {
    category: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    subcategory: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    color: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    sizeChart: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    fabric: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    product: {
      count: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    productVariant: {
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrashService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<TrashService>(TrashService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getAllDeletedItems', () => {
    it('should return empty when no trash items exist', async () => {
      mockPrisma.category.count.mockResolvedValue(0);
      mockPrisma.subcategory.count.mockResolvedValue(0);
      mockPrisma.color.count.mockResolvedValue(0);
      mockPrisma.sizeChart.count.mockResolvedValue(0);
      mockPrisma.fabric.count.mockResolvedValue(0);
      mockPrisma.product.count.mockResolvedValue(0);

      const result = await service.getAllDeletedItems(1, 50);

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 50,
        totalPages: 0,
      });
    });

    it('should return paginated trash items from multiple tables', async () => {
      const deletedDate = new Date('2024-01-01');
      mockPrisma.category.count.mockResolvedValue(1);
      mockPrisma.subcategory.count.mockResolvedValue(1);
      mockPrisma.color.count.mockResolvedValue(0);
      mockPrisma.sizeChart.count.mockResolvedValue(0);
      mockPrisma.fabric.count.mockResolvedValue(0);
      mockPrisma.product.count.mockResolvedValue(0);

      mockPrisma.category.findMany.mockResolvedValue([
        { id: 1, name: 'Deleted Category', deletedAt: deletedDate },
      ]);
      mockPrisma.subcategory.findMany.mockResolvedValue([
        { id: 2, name: 'Deleted Sub', deletedAt: new Date('2024-01-02') },
      ]);

      const result = await service.getAllDeletedItems(1, 50);

      expect(result.total).toBe(2);
      expect(result.items).toHaveLength(2);
      expect(result.items[0].type).toBe('Subcategory');
      expect(result.items[1].type).toBe('Category');
    });
  });

  describe('permanentDelete', () => {
    it('should permanently delete a Category', async () => {
      mockPrisma.category.delete.mockResolvedValue({ id: 1 });

      await service.permanentDelete('Category', '1');

      expect(mockPrisma.category.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should permanently delete a Subcategory', async () => {
      mockPrisma.subcategory.delete.mockResolvedValue({ id: 2 });

      await service.permanentDelete('Subcategory', '2');

      expect(mockPrisma.subcategory.delete).toHaveBeenCalledWith({
        where: { id: 2 },
      });
    });

    it('should permanently delete a Color', async () => {
      mockPrisma.color.delete.mockResolvedValue({ id: 3 });

      await service.permanentDelete('Color', '3');

      expect(mockPrisma.color.delete).toHaveBeenCalledWith({
        where: { id: 3 },
      });
    });

    it('should permanently delete a SizeChart', async () => {
      mockPrisma.sizeChart.delete.mockResolvedValue({ id: 4 });

      await service.permanentDelete('SizeChart', '4');

      expect(mockPrisma.sizeChart.delete).toHaveBeenCalledWith({
        where: { id: 4 },
      });
    });

    it('should permanently delete a Fabric', async () => {
      mockPrisma.fabric.delete.mockResolvedValue({ id: 5 });

      await service.permanentDelete('Fabric', '5');

      expect(mockPrisma.fabric.delete).toHaveBeenCalledWith({
        where: { id: 5 },
      });
    });

    it('should permanently delete a Product with variants in transaction', async () => {
      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          productVariant: {
            deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
          },
          product: { delete: jest.fn().mockResolvedValue({ id: 6 }) },
        });
      });

      await service.permanentDelete('Product', '6');

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException for unknown type', async () => {
      await expect(service.permanentDelete('Unknown', '1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('restoreItem', () => {
    it('should restore a Category', async () => {
      mockPrisma.category.update.mockResolvedValue({ id: 1, deletedAt: null });

      await service.restoreItem('Category', '1');

      expect(mockPrisma.category.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { deletedAt: null },
      });
    });

    it('should restore a Subcategory', async () => {
      mockPrisma.subcategory.update.mockResolvedValue({
        id: 2,
        deletedAt: null,
      });

      await service.restoreItem('Subcategory', '2');

      expect(mockPrisma.subcategory.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { deletedAt: null },
      });
    });

    it('should restore a Color', async () => {
      mockPrisma.color.update.mockResolvedValue({ id: 3, deletedAt: null });

      await service.restoreItem('Color', '3');

      expect(mockPrisma.color.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { deletedAt: null },
      });
    });

    it('should restore a SizeChart', async () => {
      mockPrisma.sizeChart.update.mockResolvedValue({ id: 4, deletedAt: null });

      await service.restoreItem('SizeChart', '4');

      expect(mockPrisma.sizeChart.update).toHaveBeenCalledWith({
        where: { id: 4 },
        data: { deletedAt: null },
      });
    });

    it('should restore a Fabric', async () => {
      mockPrisma.fabric.update.mockResolvedValue({ id: 5, deletedAt: null });

      await service.restoreItem('Fabric', '5');

      expect(mockPrisma.fabric.update).toHaveBeenCalledWith({
        where: { id: 5 },
        data: { deletedAt: null },
      });
    });

    it('should restore a Product', async () => {
      mockPrisma.product.update.mockResolvedValue({ id: 6, deletedAt: null });

      await service.restoreItem('Product', '6');

      expect(mockPrisma.product.update).toHaveBeenCalledWith({
        where: { id: 6 },
        data: { deletedAt: null },
      });
    });

    it('should throw BadRequestException for unknown type', async () => {
      await expect(service.restoreItem('Unknown', '1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('emptyTrash', () => {
    it('should delete all soft-deleted items in a transaction', async () => {
      mockPrisma.$transaction.mockImplementation((fn: any) => {
        return fn({
          productVariant: {
            deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
          },
          product: { deleteMany: jest.fn().mockResolvedValue({ count: 3 }) },
          category: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
          subcategory: {
            deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
          },
          color: { deleteMany: jest.fn().mockResolvedValue({ count: 2 }) },
          sizeChart: { deleteMany: jest.fn().mockResolvedValue({ count: 0 }) },
          fabric: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
        });
      });

      const result = await service.emptyTrash();

      expect(result.total).toBe(8);
      expect(result.products).toBe(3);
      expect(result.categories).toBe(1);
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });
});
