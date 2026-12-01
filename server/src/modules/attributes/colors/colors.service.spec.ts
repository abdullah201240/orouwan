import { Test, TestingModule } from '@nestjs/testing';
import { ColorsService } from './colors.service';
import { PrismaService } from '../../../config/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CacheInvalidationService } from '../../cache-invalidation/cache-invalidation.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreateColorDto, UpdateColorDto, ColorStatus } from './dto/color.dto';

describe('ColorsService', () => {
  let service: ColorsService;

  const mockPrismaService = {
    color: {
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

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ColorsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisService, useValue: mockRedisService },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<ColorsService>(ColorsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    // Clear Redis cache mock between tests
    mockRedisService.get.mockResolvedValue(null);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a color successfully', async () => {
      const createDto: CreateColorDto = {
        name: 'Navy Blue',
        slug: 'navy-blue',
        hexCode: '#1E3A5F',
        description: 'Deep navy blue',
        status: ColorStatus.active,
        sortOrder: 1,
      };

      mockPrismaService.color.findUnique.mockResolvedValue(null);
      mockPrismaService.color.create.mockResolvedValue({
        id: 1,
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.create(createDto);

      expect(result).toHaveProperty('id');
      expect(result.name).toBe('Navy Blue');
      expect(result.slug).toBe('navy-blue');
      expect(result.hexCode).toBe('#1E3A5F');
    });

    it('should create a color with default values', async () => {
      const createDto: CreateColorDto = {
        name: 'Red',
        slug: 'red',
        hexCode: '#FF0000',
      };

      mockPrismaService.color.findUnique.mockResolvedValue(null);
      mockPrismaService.color.create.mockResolvedValue({
        id: 2,
        ...createDto,
        status: 'draft',
        sortOrder: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.create(createDto);

      expect(result.status).toBe('draft');
      expect(result.sortOrder).toBe(0);
    });

    it('should throw conflict exception for duplicate slug', async () => {
      const createDto: CreateColorDto = {
        name: 'Blue',
        slug: 'blue',
        hexCode: '#0000FF',
      };

      mockPrismaService.color.findUnique.mockResolvedValue({
        id: 99,
        slug: 'blue',
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return colors with pagination', async () => {
      const colors = [
        { id: 1, name: 'Red', slug: 'red', hexCode: '#FF0000' },
        { id: 2, name: 'Blue', slug: 'blue', hexCode: '#0000FF' },
      ];

      mockPrismaService.color.findMany.mockResolvedValue(colors);
      mockPrismaService.color.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.meta).toMatchObject({
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should filter by status', async () => {
      mockPrismaService.color.findMany.mockResolvedValue([]);
      mockPrismaService.color.count.mockResolvedValue(0);

      await service.findAll({ status: ColorStatus.active, page: 1, limit: 10 });

      expect(mockPrismaService.color.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });

    it('should search by name or slug', async () => {
      mockPrismaService.color.findMany.mockResolvedValue([]);
      mockPrismaService.color.count.mockResolvedValue(0);

      await service.findAll({ search: 'blue', page: 1, limit: 10 });

      expect(mockPrismaService.color.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it('should sort colors', async () => {
      mockPrismaService.color.findMany.mockResolvedValue([]);
      mockPrismaService.color.count.mockResolvedValue(0);

      await service.findAll({
        sortBy: 'name',
        sortOrder: 'asc',
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.color.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { name: 'asc' },
        }),
      );
    });

    it('should return from cache if available', async () => {
      const cachedData = {
        data: [{ id: 1, name: 'Cached Color' }],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };

      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toEqual(cachedData);
      expect(mockPrismaService.color.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a color by ID', async () => {
      const color = {
        id: 1,
        name: 'Green',
        slug: 'green',
        hexCode: '#00FF00',
        deletedAt: null,
      };

      mockPrismaService.color.findUnique.mockResolvedValue(color);

      const result = await service.findOne(1);

      expect(result).toEqual(color);
    });

    it('should return from cache if available', async () => {
      const cachedColor = {
        id: 1,
        name: 'Cached Green',
      };

      mockRedisService.get.mockResolvedValue(JSON.stringify(cachedColor));

      const result = await service.findOne(1);

      expect(result).toEqual(cachedColor);
      expect(mockPrismaService.color.findUnique).not.toHaveBeenCalled();
    });

    it('should throw not found for non-existent color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw not found for deleted color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue({
        id: 1,
        deletedAt: new Date(),
      });

      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a color successfully', async () => {
      const updateDto: UpdateColorDto = {
        name: 'Updated Blue',
        hexCode: '#0000AA',
      };

      mockPrismaService.color.findUnique
        .mockResolvedValueOnce({ id: 1, slug: 'blue' })
        .mockResolvedValueOnce(null);

      mockPrismaService.color.update.mockResolvedValue({
        id: 1,
        ...updateDto,
        slug: 'blue',
      });

      const result = await service.update(1, updateDto);

      expect(result.name).toBe('Updated Blue');
      expect(result.hexCode).toBe('#0000AA');
    });

    it('should throw not found for non-existent color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Test' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw conflict for duplicate slug', async () => {
      const updateDto: UpdateColorDto = {
        slug: 'existing-slug',
      };

      mockPrismaService.color.findUnique
        .mockResolvedValueOnce({ id: 1, slug: 'old-slug' })
        .mockResolvedValueOnce({ id: 2, slug: 'existing-slug' });

      await expect(service.update(1, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue({
        id: 1,
        deletedAt: null,
      });

      mockPrismaService.color.update.mockResolvedValue({
        id: 1,
        deletedAt: new Date(),
      });

      const result = await service.remove(1);

      expect(result).toHaveProperty('id');
      expect(mockPrismaService.color.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ deletedAt: expect.any(Date) }),
        }),
      );
    });

    it('should throw not found for non-existent color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw not found for already deleted color', async () => {
      mockPrismaService.color.findUnique.mockResolvedValue({
        id: 1,
        deletedAt: new Date(),
      });

      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });
  });
});
