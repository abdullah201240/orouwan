import { Test, TestingModule } from '@nestjs/testing';
import { SizeChartsService } from './size-charts.service';
import { PrismaService } from '../../../config/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CacheInvalidationService } from '../../cache-invalidation/cache-invalidation.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  CreateSizeChartDto,
  UpdateSizeChartDto,
  SizeUnit,
  SizeChartStatus,
} from './dto/size-chart.dto';

describe('SizeChartsService', () => {
  let service: SizeChartsService;

  const mockPrismaService = {
    sizeChart: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockRedisService = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    keys: jest.fn().mockResolvedValue([]),
    delByPattern: jest.fn().mockResolvedValue(0),
  };

  const mockCacheInvalidation = {
    invalidateNavigationCache: jest.fn().mockResolvedValue(undefined),
    invalidateProductCache: jest.fn().mockResolvedValue(undefined),
    invalidateHomepageCache: jest.fn().mockResolvedValue(undefined),
    invalidateDiscountCache: jest.fn().mockResolvedValue(undefined),
    invalidateStockCache: jest.fn().mockResolvedValue(undefined),
    invalidatePopupCache: jest.fn().mockResolvedValue(undefined),
    invalidateBannerCache: jest.fn().mockResolvedValue(undefined),
    invalidateAttributeCache: jest.fn().mockResolvedValue(undefined),
    deleteKeys: jest.fn().mockResolvedValue(undefined),
    deleteByPatterns: jest.fn().mockResolvedValue(undefined),
    revalidatePages: jest.fn().mockResolvedValue(undefined),
  };

  const mockSizeChart = {
    id: 1,
    name: 'T-Shirt Size Chart',
    slug: 't-shirt-size-chart',
    description: 'Standard size chart for t-shirts',
    unit: SizeUnit.cm,
    measurements: ['chest', 'waist', 'hip'],
    sizes: [
      { size: 'S', chest: 36, waist: 30, hip: 36 },
      { size: 'M', chest: 38, waist: 32, hip: 38 },
    ],
    categoryId: null,
    status: 'draft',
    sortOrder: 0,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SizeChartsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisService, useValue: mockRedisService },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<SizeChartsService>(SizeChartsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockRedisService.get.mockResolvedValue(null);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto: CreateSizeChartDto = {
      name: 'T-Shirt Size Chart',
      unit: SizeUnit.cm,
      measurements: ['chest', 'waist', 'hip'],
      sizes: [{ size: 'S', chest: 36, waist: 30, hip: 36 }],
    };

    it('should create a size chart successfully', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(null);
      mockPrismaService.sizeChart.create.mockResolvedValue(mockSizeChart);

      const result = await service.create(createDto);

      expect(result).toEqual(mockSizeChart);
      expect(mockPrismaService.sizeChart.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: createDto.name,
          slug: expect.any(String),
          unit: createDto.unit,
          measurements: createDto.measurements,
          sizes: createDto.sizes,
          status: 'draft',
        }),
      });
    });

    it('should auto-generate slug if not provided', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(null);
      mockPrismaService.sizeChart.create.mockResolvedValue({
        ...mockSizeChart,
        slug: 't-shirt-size-chart',
      });

      await service.create(createDto);

      expect(mockPrismaService.sizeChart.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          slug: 't-shirt-size-chart',
        }),
      });
    });

    it('should throw ConflictException if slug already exists', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(mockSizeChart);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    const mockSizeCharts = [mockSizeChart];

    it('should return size charts with pagination metadata', async () => {
      mockPrismaService.sizeChart.findMany.mockResolvedValue(mockSizeCharts);
      mockPrismaService.sizeChart.count.mockResolvedValue(1);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });

      expect(result).toEqual({
        data: mockSizeCharts,
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });
    });

    it('should filter by search term', async () => {
      mockPrismaService.sizeChart.findMany.mockResolvedValue([]);
      mockPrismaService.sizeChart.count.mockResolvedValue(0);

      await service.findAll({
        search: 't-shirt',
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.sizeChart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              expect.objectContaining({ name: expect.any(Object) }),
              expect.objectContaining({ slug: expect.any(Object) }),
            ]),
          }),
        }),
      );
    });

    it('should filter by status', async () => {
      mockPrismaService.sizeChart.findMany.mockResolvedValue([]);
      mockPrismaService.sizeChart.count.mockResolvedValue(0);

      await service.findAll({
        status: SizeChartStatus.active,
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.sizeChart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'active',
          }),
        }),
      );
    });

    it('should filter by categoryId', async () => {
      mockPrismaService.sizeChart.findMany.mockResolvedValue([]);
      mockPrismaService.sizeChart.count.mockResolvedValue(0);

      await service.findAll({
        categoryId: 5,
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.sizeChart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categoryId: 5,
          }),
        }),
      );
    });

    it('should exclude deleted size charts', async () => {
      mockPrismaService.sizeChart.findMany.mockResolvedValue([]);
      mockPrismaService.sizeChart.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10 });

      expect(mockPrismaService.sizeChart.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
          }),
        }),
      );
    });

    it('should use cache if available', async () => {
      const cachedData = {
        data: [mockSizeChart],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.meta).toEqual(cachedData.meta);
      expect(mockPrismaService.sizeChart.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a size chart by id', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(mockSizeChart);

      const result = await service.findOne(1);

      expect(result).toEqual(mockSizeChart);
      expect(mockPrismaService.sizeChart.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: expect.any(Object),
      });
    });

    it('should throw NotFoundException if size chart not found', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if size chart is deleted', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue({
        ...mockSizeChart,
        deletedAt: new Date(),
      });

      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });

    it('should use cache if available', async () => {
      mockRedisService.get.mockResolvedValue(JSON.stringify(mockSizeChart));

      const result = await service.findOne(1);

      expect(result.id).toEqual(mockSizeChart.id);
      expect(result.name).toEqual(mockSizeChart.name);
      expect(mockPrismaService.sizeChart.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const updateDto: UpdateSizeChartDto = {
      name: 'Updated Size Chart',
    };

    it('should update a size chart successfully', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(mockSizeChart);
      mockPrismaService.sizeChart.update.mockResolvedValue({
        ...mockSizeChart,
        ...updateDto,
      });

      const result = await service.update(1, updateDto);

      expect(result).toMatchObject(updateDto);
      expect(mockPrismaService.sizeChart.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
    });

    it('should throw NotFoundException if size chart not found', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(null);

      await expect(service.update(999, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if size chart is deleted', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue({
        ...mockSizeChart,
        deletedAt: new Date(),
      });

      await expect(service.update(1, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if updating to existing slug', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(mockSizeChart);
      mockPrismaService.sizeChart.findUnique.mockResolvedValueOnce(
        mockSizeChart,
      ); // Check existing
      mockPrismaService.sizeChart.findUnique.mockResolvedValueOnce({
        id: 2,
      }); // Check duplicate

      await expect(
        service.update(1, { slug: 'existing-slug' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should soft delete a size chart', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(mockSizeChart);
      mockPrismaService.sizeChart.update.mockResolvedValue({
        ...mockSizeChart,
        deletedAt: new Date(),
      });

      const result = await service.remove(1);

      expect(result).toEqual({ message: 'Size chart deleted successfully' });
      expect(mockPrismaService.sizeChart.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { deletedAt: expect.any(Date) },
      });
    });

    it('should throw NotFoundException if size chart not found', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if size chart is already deleted', async () => {
      mockPrismaService.sizeChart.findUnique.mockResolvedValue({
        ...mockSizeChart,
        deletedAt: new Date(),
      });

      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });
  });
});
