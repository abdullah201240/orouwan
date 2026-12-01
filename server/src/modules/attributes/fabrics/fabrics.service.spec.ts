import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { FabricsService } from './fabrics.service';
import { PrismaService } from '../../../config/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { CacheInvalidationService } from '../../cache-invalidation/cache-invalidation.service';

describe('FabricsService', () => {
  let service: FabricsService;

  const mockPrisma = {
    fabric: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidateAttributeCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockFabric = {
    id: 1,
    name: 'Cotton',
    slug: 'cotton',
    description: 'Premium cotton',
    status: 'active',
    sortOrder: 0,
    deletedAt: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FabricsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<FabricsService>(FabricsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a fabric with auto-generated slug', async () => {
      const createDto = { name: 'Silk Fabric' };
      mockPrisma.fabric.findUnique.mockResolvedValue(null);
      mockPrisma.fabric.create.mockResolvedValue({
        ...mockFabric,
        name: 'Silk Fabric',
        slug: 'silk-fabric',
      });

      const result = await service.create(createDto);

      expect(result.slug).toBe('silk-fabric');
      expect(mockPrisma.fabric.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Silk Fabric',
          slug: 'silk-fabric',
        }),
      });
    });

    it('should use provided slug', async () => {
      const createDto = { name: 'Cotton', slug: 'custom-slug' };
      mockPrisma.fabric.findUnique.mockResolvedValue(null);
      mockPrisma.fabric.create.mockResolvedValue({
        ...mockFabric,
        slug: 'custom-slug',
      });

      const result = await service.create(createDto);

      expect(result.slug).toBe('custom-slug');
    });

    it('should throw ConflictException when slug already exists', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue(mockFabric);

      await expect(
        service.create({ name: 'Cotton', slug: 'cotton' } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('should invalidate cache after creation', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue(null);
      mockPrisma.fabric.create.mockResolvedValue(mockFabric);

      await service.create({ name: 'Cotton' });

      expect(
        mockCacheInvalidation.invalidateAttributeCache,
      ).toHaveBeenCalledWith('fabrics:');
    });
  });

  describe('findAll', () => {
    it('should return cached result when available', async () => {
      const fabricJson = {
        ...mockFabric,
        createdAt: mockFabric.createdAt.toISOString(),
        updatedAt: mockFabric.updatedAt.toISOString(),
      };
      const cachedResult = {
        data: [fabricJson],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockRedis.get.mockResolvedValue(JSON.stringify(cachedResult));

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result).toEqual(cachedResult);
      expect(mockPrisma.fabric.findMany).not.toHaveBeenCalled();
    });

    it('should query database and cache result when not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findMany.mockResolvedValue([mockFabric]);
      mockPrisma.fabric.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockFabric]);
      expect(result.meta.total).toBe(1);
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should apply search filter', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findMany.mockResolvedValue([]);
      mockPrisma.fabric.count.mockResolvedValue(0);

      await service.findAll({ search: 'cotton', page: 1, limit: 10 });

      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { name: { contains: 'cotton', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('should apply status filter', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findMany.mockResolvedValue([]);
      mockPrisma.fabric.count.mockResolvedValue(0);

      await service.findAll({ status: 'active', page: 1, limit: 10 } as any);

      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });

    it('should always filter out soft-deleted fabrics', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findMany.mockResolvedValue([]);
      mockPrisma.fabric.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10 });

      expect(mockPrisma.fabric.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ deletedAt: null }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return cached result when available', async () => {
      const fabricJson = {
        ...mockFabric,
        createdAt: mockFabric.createdAt.toISOString(),
        updatedAt: mockFabric.updatedAt.toISOString(),
      };
      mockRedis.get.mockResolvedValue(JSON.stringify(fabricJson));

      const result = await service.findOne(1);

      expect(result).toEqual(fabricJson);
      expect(mockPrisma.fabric.findUnique).not.toHaveBeenCalled();
    });

    it('should query database and cache when not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findUnique.mockResolvedValue(mockFabric);

      const result = await service.findOne(1);

      expect(result).toEqual(mockFabric);
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should throw NotFoundException when fabric not found', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when fabric is soft-deleted', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.fabric.findUnique.mockResolvedValue({
        ...mockFabric,
        deletedAt: new Date(),
      });

      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a fabric', async () => {
      const updateDto = { name: 'Updated Cotton' };
      const updated = { ...mockFabric, name: 'Updated Cotton' };
      mockPrisma.fabric.findUnique.mockResolvedValue(mockFabric);
      mockPrisma.fabric.update.mockResolvedValue(updated);

      const result = await service.update(1, updateDto);

      expect(result.name).toBe('Updated Cotton');
      expect(
        mockCacheInvalidation.invalidateAttributeCache,
      ).toHaveBeenCalledWith('fabrics:');
    });

    it('should throw NotFoundException when fabric not found', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when fabric is soft-deleted', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue({
        ...mockFabric,
        deletedAt: new Date(),
      });

      await expect(service.update(1, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when new slug already exists', async () => {
      mockPrisma.fabric.findUnique
        .mockResolvedValueOnce(mockFabric) // existence check
        .mockResolvedValueOnce({ id: 2, slug: 'existing-slug' }); // slug duplicate check

      await expect(
        service.update(1, { slug: 'existing-slug' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should soft-delete a fabric', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue(mockFabric);
      mockPrisma.fabric.update.mockResolvedValue({
        ...mockFabric,
        deletedAt: new Date(),
      });

      const result = await service.remove(1);

      expect(result.message).toBe('Fabric deleted successfully');
      expect(mockPrisma.fabric.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      });
      expect(
        mockCacheInvalidation.invalidateAttributeCache,
      ).toHaveBeenCalledWith('fabrics:');
    });

    it('should throw NotFoundException when fabric not found', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when fabric already deleted', async () => {
      mockPrisma.fabric.findUnique.mockResolvedValue({
        ...mockFabric,
        deletedAt: new Date(),
      });

      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });
  });
});
