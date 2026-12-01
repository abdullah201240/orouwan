import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { BannersService } from './banners.service';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';

describe('BannersService', () => {
  let service: BannersService;

  const mockPrisma = {
    banner: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockStorage = {
    uploadFile: jest.fn(),
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidateBannerCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockBanner = {
    id: 1,
    title: 'Spring Sale',
    subtitle: 'Up to 50% off',
    image: '/banners/spring.avif',
    type: 'hero',
    status: 'active',
    sortOrder: 0,
    primaryLink: '/collections/spring',
    primaryLabel: 'Shop Now',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BannersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<BannersService>(BannersService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a banner', async () => {
      const createDto = { title: 'Spring Sale', image: '/banners/spring.avif' };
      mockPrisma.banner.create.mockResolvedValue(mockBanner);

      const result = await service.create(createDto);

      expect(result).toEqual(mockBanner);
      expect(mockCacheInvalidation.invalidateBannerCache).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated banners', async () => {
      mockPrisma.banner.findMany.mockResolvedValue([mockBanner]);
      mockPrisma.banner.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockBanner]);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('should apply type filter', async () => {
      mockPrisma.banner.findMany.mockResolvedValue([]);
      mockPrisma.banner.count.mockResolvedValue(0);

      await service.findAll({ type: 'hero', page: 1, limit: 10 } as any);

      expect(mockPrisma.banner.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: 'hero' }),
        }),
      );
    });

    it('should apply status filter', async () => {
      mockPrisma.banner.findMany.mockResolvedValue([]);
      mockPrisma.banner.count.mockResolvedValue(0);

      await service.findAll({ status: 'active', page: 1, limit: 10 } as any);

      expect(mockPrisma.banner.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });

    it('should apply search filter', async () => {
      mockPrisma.banner.findMany.mockResolvedValue([]);
      mockPrisma.banner.count.mockResolvedValue(0);

      await service.findAll({ search: 'spring', page: 1, limit: 10 });

      expect(mockPrisma.banner.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { title: { contains: 'spring', mode: 'insensitive' } },
              { subtitle: { contains: 'spring', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a banner by id', async () => {
      mockPrisma.banner.findUnique.mockResolvedValue(mockBanner);

      const result = await service.findOne(1);

      expect(result).toEqual(mockBanner);
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.banner.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a banner', async () => {
      const updateDto = { title: 'Updated Banner' };
      const updated = { ...mockBanner, title: 'Updated Banner' };
      mockPrisma.banner.findUnique.mockResolvedValue(mockBanner);
      mockPrisma.banner.update.mockResolvedValue(updated);

      const result = await service.update(1, updateDto);

      expect(result.title).toBe('Updated Banner');
      expect(mockCacheInvalidation.invalidateBannerCache).toHaveBeenCalled();
    });

    it('should throw NotFoundException when banner not found', async () => {
      mockPrisma.banner.findUnique.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a banner', async () => {
      mockPrisma.banner.findUnique.mockResolvedValue(mockBanner);
      mockPrisma.banner.delete.mockResolvedValue(mockBanner);

      await service.remove(1);

      expect(mockPrisma.banner.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockCacheInvalidation.invalidateBannerCache).toHaveBeenCalled();
    });

    it('should throw NotFoundException when banner not found', async () => {
      mockPrisma.banner.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getActiveHeroBanner', () => {
    it('should return cached hero banner', async () => {
      const cached = { title: 'Cached Hero', image: '/hero.avif' };
      mockRedis.get.mockResolvedValue(JSON.stringify(cached));

      const result = await service.getActiveHeroBanner();

      expect(result).toEqual(cached);
      expect(mockPrisma.banner.findFirst).not.toHaveBeenCalled();
    });

    it('should return default hero banner when none active', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.banner.findFirst.mockResolvedValue(null);

      const result = await service.getActiveHeroBanner();

      expect(result.title).toBe('COLLECTION IS LIVE');
      expect(result.image).toBe('/hero.avif');
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should return active hero banner from database', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.banner.findFirst.mockResolvedValue(mockBanner);

      const result = await service.getActiveHeroBanner();

      expect(result.title).toBe('Spring Sale');
      expect(mockRedis.set).toHaveBeenCalled();
    });
  });

  describe('getActiveTopBanners', () => {
    it('should return cached top banners', async () => {
      const bannerJson = {
        ...mockBanner,
        createdAt: mockBanner.createdAt.toISOString(),
        updatedAt: mockBanner.updatedAt.toISOString(),
      };
      const cached = [bannerJson];
      mockRedis.get.mockResolvedValue(JSON.stringify(cached));

      const result = await service.getActiveTopBanners();

      expect(result).toEqual(cached);
    });

    it('should query database when not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.banner.findMany.mockResolvedValue([mockBanner]);

      const result = await service.getActiveTopBanners();

      expect(result).toEqual([mockBanner]);
      expect(mockRedis.set).toHaveBeenCalled();
    });
  });

  describe('getStats', () => {
    it('should return banner statistics', async () => {
      mockPrisma.banner.count
        .mockResolvedValueOnce(20) // total
        .mockResolvedValueOnce(10) // active
        .mockResolvedValueOnce(5) // inactive
        .mockResolvedValueOnce(5); // scheduled

      const result = await service.getStats();

      expect(result).toEqual({
        total: 20,
        active: 10,
        inactive: 5,
        scheduled: 5,
      });
    });
  });

  describe('uploadImage', () => {
    it('should upload an image and return url/path', async () => {
      mockStorage.uploadFile.mockResolvedValue({
        url: 'https://cdn.example.com/banners/test.avif',
        path: 'banners/test.avif',
      });

      const result = await service.uploadImage(
        Buffer.from('test'),
        'test.avif',
      );

      expect(result.url).toBe('https://cdn.example.com/banners/test.avif');
      expect(result.path).toBe('banners/test.avif');
      expect(mockStorage.uploadFile).toHaveBeenCalledWith(
        expect.any(Buffer),
        'test.avif',
        { folder: 'banners' },
      );
    });
  });
});
