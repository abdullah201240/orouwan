import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { ProductsService } from '../products/products.service';
import { CategoriesService } from '../categories/categories.service';
import { BannersService } from '../banners/banners.service';
import { ProductStatus } from '../products/dto/product.dto';

export interface CategoryData {
  id: string;
  name: string;
  slug: string;
  [key: string]: unknown;
}

export interface ProductData {
  id: string;
  name: string;
  slug: string;
  [key: string]: unknown;
}

export interface CategoryResponse {
  data: CategoryData[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ProductResponse {
  products: ProductData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HomepageData {
  hero: HeroBanner;
  featuredCategories: CategoryData[];
  newArrivals: ProductData[];
  featuredProducts: ProductData[];
}

export interface HeroBanner {
  title: string;
  subtitle?: string;
  image: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
}

@Injectable()
export class HomepageService {
  private readonly logger = new Logger(HomepageService.name);
  private readonly CACHE_TTL = 3600; // 1 hour - long cache with manual invalidation for top speed
  private readonly CACHE_KEY = 'homepage:data';

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
    private readonly productsService: ProductsService,
    private readonly categoriesService: CategoriesService,
    private readonly bannersService: BannersService,
  ) {}

  async getHomepageData(): Promise<HomepageData> {
    // Try to get from cache first
    const cached = await this.redis.get(this.CACHE_KEY);

    if (cached) {
      this.logger.debug('Cache hit for homepage data');
      return JSON.parse(cached) as HomepageData;
    }

    this.logger.log('Cache miss for homepage data - performing lean fetch');

    // WORLD-CLASS OPTIMIZATION: Lean parallel fetching
    // Instead of using generic findAll which fetches deep relations, we use lean queries here
    const [hero, featuredCategories, newArrivals, featuredProducts] =
      await Promise.all([
        this.bannersService.getActiveHeroBanner(),

        // Lean categories
        this.prisma.category.findMany({
          where: { status: 'active', deletedAt: null },
          take: 3,
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
            imageKitId: true,
          },
        }),

        // Lean New Arrivals (Only top variants and essential fields)
        this.prisma.product.findMany({
          where: { status: ProductStatus.active, deletedAt: null },
          take: 12,
          orderBy: { createdAt: 'desc' },
          include: {
            variants: {
              take: 4, // Max 4 variants per product on homepage
              include: {
                color: { select: { name: true, hexCode: true } },
                images: { take: 2, orderBy: { sortOrder: 'asc' } },
                inventory: { select: { size: true, stock: true } },
              },
            },
          },
        }),

        // Lean Featured Products
        this.prisma.product.findMany({
          where: {
            status: ProductStatus.active,
            deletedAt: null,
            isFeatured: true,
          },
          take: 8,
          orderBy: { sortOrder: 'asc' },
          include: {
            variants: {
              take: 4,
              include: {
                color: { select: { name: true, hexCode: true } },
                images: { take: 2, orderBy: { sortOrder: 'asc' } },
                inventory: { select: { size: true, stock: true } },
              },
            },
          },
        }),
      ]);

    const data = {
      hero,
      featuredCategories: featuredCategories.map((cat) => ({
        ...cat,
        image: cat.image, // URL formatting should happen on client or via helper
      })) as any,
      newArrivals: newArrivals as any,
      featuredProducts: featuredProducts as any,
    };

    // Cache the result
    await this.redis.set(this.CACHE_KEY, JSON.stringify(data), this.CACHE_TTL);

    return data;
  }

  async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateHomepageCache();
  }
}
