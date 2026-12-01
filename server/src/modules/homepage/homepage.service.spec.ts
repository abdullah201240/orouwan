import { Test, TestingModule } from '@nestjs/testing';
import { HomepageService } from './homepage.service';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { ProductsService } from '../products/products.service';
import { CategoriesService } from '../categories/categories.service';
import { BannersService } from '../banners/banners.service';

describe('HomepageService', () => {
  let service: HomepageService;

  const mockPrisma = {
    category: {
      findMany: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidateHomepageCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockProductsService = {};
  const mockCategoriesService = {};

  const mockBannersService = {
    getActiveHeroBanner: jest.fn(),
  };

  const mockHeroBanner = {
    title: 'COLLECTION IS LIVE',
    subtitle: "SPRING'26",
    image: '/hero.avif',
    primaryLink: '/collections/all',
    primaryLabel: 'Shop Now',
  };

  const mockCategories = [
    { id: 1, name: 'Men', slug: 'men', image: '/men.jpg', imageKitId: 'kit1' },
    {
      id: 2,
      name: 'Women',
      slug: 'women',
      image: '/women.jpg',
      imageKitId: 'kit2',
    },
  ];

  const mockProducts = [
    { id: 1, name: 'T-Shirt', slug: 't-shirt', variants: [] },
    { id: 2, name: 'Polo', slug: 'polo', variants: [] },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HomepageService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
        { provide: ProductsService, useValue: mockProductsService },
        { provide: CategoriesService, useValue: mockCategoriesService },
        { provide: BannersService, useValue: mockBannersService },
      ],
    }).compile();

    service = module.get<HomepageService>(HomepageService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getHomepageData', () => {
    it('should return cached homepage data when available', async () => {
      const cachedData = {
        hero: mockHeroBanner,
        featuredCategories: mockCategories,
        newArrivals: mockProducts,
        featuredProducts: mockProducts,
      };
      mockRedis.get.mockResolvedValue(JSON.stringify(cachedData));

      const result = await service.getHomepageData();

      expect(result).toEqual(cachedData);
      expect(mockPrisma.category.findMany).not.toHaveBeenCalled();
      expect(mockPrisma.product.findMany).not.toHaveBeenCalled();
    });

    it('should fetch from database when cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockBannersService.getActiveHeroBanner.mockResolvedValue(mockHeroBanner);
      mockPrisma.category.findMany.mockResolvedValue(mockCategories);
      mockPrisma.product.findMany
        .mockResolvedValueOnce(mockProducts) // newArrivals
        .mockResolvedValueOnce([mockProducts[0]]); // featuredProducts
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.getHomepageData();

      expect(result.hero).toEqual(mockHeroBanner);
      expect(result.featuredCategories).toHaveLength(2);
      expect(result.newArrivals).toHaveLength(2);
      expect(result.featuredProducts).toHaveLength(1);
      expect(mockRedis.set).toHaveBeenCalledWith(
        'homepage:data',
        expect.any(String),
        3600,
      );
    });

    it('should use lean queries for performance', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockBannersService.getActiveHeroBanner.mockResolvedValue(mockHeroBanner);
      mockPrisma.category.findMany.mockResolvedValue([]);
      mockPrisma.product.findMany.mockResolvedValue([]).mockResolvedValue([]);
      mockRedis.set.mockResolvedValue(undefined);

      await service.getHomepageData();

      // Categories should use select (lean)
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            id: true,
            name: true,
            slug: true,
          }),
          take: 3,
        }),
      );

      // Products should use include (for variants)
      expect(mockPrisma.product.findMany).toHaveBeenCalledTimes(2);
    });

    it('should return empty arrays when no data', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockBannersService.getActiveHeroBanner.mockResolvedValue({
        title: 'Default',
        image: '/hero.avif',
      });
      mockPrisma.category.findMany.mockResolvedValue([]);
      mockPrisma.product.findMany.mockResolvedValue([]).mockResolvedValue([]);
      mockRedis.set.mockResolvedValue(undefined);

      const result = await service.getHomepageData();

      expect(result.featuredCategories).toEqual([]);
      expect(result.newArrivals).toEqual([]);
      expect(result.featuredProducts).toEqual([]);
    });
  });

  describe('invalidateCache', () => {
    it('should call cache invalidation service', async () => {
      await service.invalidateCache();

      expect(mockCacheInvalidation.invalidateHomepageCache).toHaveBeenCalled();
    });
  });
});
