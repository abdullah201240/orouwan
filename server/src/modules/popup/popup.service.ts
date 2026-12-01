import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';
import { Popup as PrismaPopup } from '../../../generated/prisma/client';
import { CreatePopupDto, UpdatePopupDto, PopupQueryDto } from './dto/popup.dto';
export type Popup = PrismaPopup;

export interface PaginatedPopups {
  data: Popup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class PopupService {
  private readonly logger = new Logger(PopupService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'popup:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async create(createPopupDto: CreatePopupDto): Promise<Popup> {
    // If enabling this popup, disable all others first
    if (createPopupDto.enabled) {
      await this.prisma.popup.updateMany({
        where: { enabled: true },
        data: { enabled: false },
      });
    }

    const popup = await this.prisma.popup.create({
      data: createPopupDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Popup created: ${popup.id}`);

    return popup;
  }

  async findAll(query: PopupQueryDto): Promise<PaginatedPopups> {
    const { enabled, page = 1, limit = 10 } = query;

    const where: Record<string, unknown> = {};

    if (enabled !== undefined) {
      where.enabled = enabled;
    }

    const [popups, total] = await Promise.all([
      this.prisma.popup.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          sortOrder: 'asc',
        },
      }),
      this.prisma.popup.count({ where }),
    ]);

    return {
      data: popups,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<Popup> {
    const popup = await this.prisma.popup.findUnique({
      where: { id },
    });

    if (!popup) {
      throw new NotFoundException(`Popup with ID ${id} not found`);
    }

    return popup;
  }

  async update(id: number, updatePopupDto: UpdatePopupDto): Promise<Popup> {
    await this.findOne(id);

    // If enabling this popup, disable all others first
    if (updatePopupDto.enabled === true) {
      await this.prisma.popup.updateMany({
        where: {
          enabled: true,
          id: { not: id },
        },
        data: { enabled: false },
      });
    }

    const popup = await this.prisma.popup.update({
      where: { id },
      data: updatePopupDto,
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Popup updated: ${popup.id}`);

    return popup;
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);

    await this.prisma.popup.delete({
      where: { id },
    });

    // Invalidate cache
    await this.invalidateCache();
    this.logger.log(`Popup deleted: ${id}`);
  }

  async getActivePopup(): Promise<Popup | null> {
    const cacheKey = `${this.CACHE_PREFIX}active`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      this.logger.debug('Cache hit for active popup');
      return JSON.parse(cached);
    }

    const popup = await this.prisma.popup.findFirst({
      where: {
        enabled: true,
      },
      orderBy: { sortOrder: 'asc' },
    });

    // Cache the result (even if null to prevent repeated queries)
    await this.redis.set(cacheKey, JSON.stringify(popup), this.CACHE_TTL);

    return popup;
  }

  async uploadImage(buffer: Buffer, filename: string) {
    const result = await this.storage.uploadFile(buffer, filename, {
      folder: 'popups',
    });

    return {
      url: result.url,
      path: result.path,
    };
  }

  private async invalidateCache(): Promise<void> {
    await this.cacheInvalidation.invalidatePopupCache();
  }
}
