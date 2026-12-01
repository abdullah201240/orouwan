import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import {
  CreateBannerDto,
  UpdateBannerDto,
  BannerQueryDto,
  BannerStatus,
  BannerType,
} from './dto/banner.dto';

export type Banner = any;

export interface HeroBannerResponse {
  title: string;
  subtitle?: string;
  image: string;
  primaryLink?: string;
  primaryLabel?: string;
  secondaryLink?: string;
  secondaryLabel?: string;
}

export interface BannerStats {
  total: number;
  active: number;
  inactive: number;
  scheduled: number;
}

export interface PaginatedBanners {
  data: Banner[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class BannersService {
  private readonly logger = new Logger(BannersService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'banners:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createBannerDto: CreateBannerDto): Promise<Banner> {
    const banner = await this.prisma.banner.create({
      data: createBannerDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Banner created: ${banner.id}`);

    return banner;
  }

  async findAll(query: BannerQueryDto): Promise<PaginatedBanners> {
    const {
      search,
      type,
      status,
      page = 1,
      limit = 10,
      sortBy = 'sortOrder',
      sortOrder = 'asc',
    } = query;

    const where: Record<string, unknown> = {};

    if (type) {
      where.type = type;
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { subtitle: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [banners, total] = await Promise.all([
      this.prisma.banner.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.banner.count({ where }),
    ]);

    return {
      data: banners,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<Banner> {
    const banner = await this.prisma.banner.findUnique({
      where: { id },
    });

    if (!banner) {
      throw new NotFoundException(`Banner with ID ${id} not found`);
    }

    return banner;
  }

  async update(id: number, updateBannerDto: UpdateBannerDto): Promise<Banner> {
    await this.findOne(id);

    const banner = await this.prisma.banner.update({
      where: { id },
      data: updateBannerDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Banner updated: ${banner.id}`);

    return banner;
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);

    await this.prisma.banner.delete({
      where: { id },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Banner deleted: ${id}`);
  }

  async getActiveHeroBanner(): Promise<HeroBannerResponse> {
    const cacheKey = `${this.CACHE_PREFIX}hero`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for hero banner');
      return JSON.parse(cached) as HeroBannerResponse;
    }

    const banner = await this.prisma.banner.findFirst({
      where: {
        type: BannerType.hero,
        status: BannerStatus.active,
      },
      orderBy: { sortOrder: 'asc' },
    });

    let result: HeroBannerResponse;
    if (!banner) {
      result = {
        title: 'COLLECTION IS LIVE',
        subtitle: "SPRING'26",
        image: '/hero.avif',
        primaryLink: '/collections/all',
        primaryLabel: 'Shop Now',
        secondaryLink: '/collections/all',
        secondaryLabel: 'View Collection',
      };
    } else {
      result = {
        title: banner.title,
        subtitle: banner.subtitle ?? undefined,
        image: banner.image || '/hero.avif',
        primaryLink: banner.primaryLink ?? undefined,
        primaryLabel: banner.primaryLabel ?? undefined,
        secondaryLink: banner.secondaryLink || '/collections/all',
        secondaryLabel: banner.secondaryLabel || 'View Collection',
      };
    }

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async getActiveTopBanners(): Promise<Banner[]> {
    const cacheKey = `${this.CACHE_PREFIX}top`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for top banners');
      return JSON.parse(cached) as Banner[];
    }

    const banners = await this.prisma.banner.findMany({
      where: {
        type: BannerType.top,
        status: BannerStatus.active,
      },
      orderBy: { sortOrder: 'asc' },
    });

    // Cache the result
    await this.redis.set(cacheKey, JSON.stringify(banners), this.CACHE_TTL);

    return banners;
  }

  async getStats(): Promise<BannerStats> {
    const [total, active, inactive, scheduled] = await Promise.all([
      this.prisma.banner.count(),
      this.prisma.banner.count({ where: { status: BannerStatus.active } }),
      this.prisma.banner.count({ where: { status: BannerStatus.inactive } }),
      this.prisma.banner.count({ where: { status: BannerStatus.scheduled } }),
    ]);

    return { total, active, inactive, scheduled };
  }

  async uploadImage(buffer: Buffer, filename: string) {
    const result = await this.storage.uploadFile(buffer, filename, {
      folder: 'banners',
    });

    return {
      url: result.url,
      path: result.path,
    };
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidateBannerCache();
  }
}
