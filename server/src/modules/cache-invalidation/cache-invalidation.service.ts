import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

/**
 * Centralized cache invalidation service.
 *
 * Consolidates all Redis cache clearing and Next.js ISR revalidation
 * logic into a single place so that every module uses the same
 * consistent strategy instead of duplicating fetch/invalidation code.
 */
@Injectable()
export class CacheInvalidationService {
  private readonly logger = new Logger(CacheInvalidationService.name);

  constructor(private readonly redis: RedisService) {}

  // ── Next.js ISR Revalidation ──────────────────────────────────────

  /**
   * Revalidate one or more Next.js pages / tags in a single batch.
   * Fires all revalidation requests in parallel with a 5-second timeout each.
   */
  async revalidatePages(
    paths: string[] = [],
    tags: string[] = [],
  ): Promise<void> {
    const secret = process.env.REVALIDATION_SECRET;
    if (!secret) {
      this.logger.warn(
        'REVALIDATION_SECRET not set — skipping Next.js ISR revalidation',
      );
      return;
    }

    const nextAppUrl = process.env.NEXT_APP_URL || 'http://localhost:3000';
    const fetchConfig: RequestInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000),
    };

    const requests: Promise<void>[] = [];

    for (const path of paths) {
      requests.push(
        this.fireRevalidation(nextAppUrl, { path, secret }, fetchConfig),
      );
    }

    for (const tag of tags) {
      requests.push(
        this.fireRevalidation(nextAppUrl, { tag, secret }, fetchConfig),
      );
    }

    await Promise.allSettled(requests);
  }

  private async fireRevalidation(
    baseUrl: string,
    body: Record<string, string>,
    config: RequestInit,
  ): Promise<void> {
    try {
      const res = await fetch(`${baseUrl}/api/revalidate`, {
        ...config,
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        this.logger.warn(
          `ISR revalidation failed for ${JSON.stringify(body)}: HTTP ${res.status}`,
        );
      }
    } catch (error) {
      this.logger.warn(
        `ISR revalidation error for ${JSON.stringify(body)}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // ── Redis Key Invalidation ────────────────────────────────────────

  /**
   * Delete exact Redis keys.
   */
  async deleteKeys(...keys: string[]): Promise<void> {
    try {
      await Promise.all(keys.map((k) => this.redis.del(k)));
    } catch (error) {
      this.logger.warn(
        `Redis key deletion failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Delete Redis keys matching glob patterns (uses SCAN internally).
   */
  async deleteByPatterns(...patterns: string[]): Promise<void> {
    try {
      await Promise.all(patterns.map((p) => this.redis.delByPattern(p)));
    } catch (error) {
      this.logger.warn(
        `Redis pattern deletion failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  // ── Domain-Specific Invalidation Helpers ──────────────────────────

  /**
   * Invalidate all product-related caches (Redis + ISR pages).
   * Call this when products are created, updated, or deleted.
   */
  async invalidateProductCache(categoryId?: number): Promise<void> {
    if (categoryId) {
      await this.deleteByPatterns(
        `products:category:${categoryId}:*`,
        'products:list:*',
        'products:cursor:*',
        'products:bff:*',
      );
    } else {
      await this.deleteByPatterns('products:*');
    }

    // Explicitly delete search index to prevent stale search cache
    await this.deleteKeys('products:search-index:v2');

    // Products appear on the homepage too
    await this.deleteKeys('homepage:data');

    await this.revalidatePages(
      ['/products/[slug]', '/collections/[slug]', '/'],
      ['products', 'homepage'],
    );
  }

  /**
   * Invalidate homepage cache (Redis + ISR).
   */
  async invalidateHomepageCache(): Promise<void> {
    await this.deleteKeys('homepage:data');
    await this.revalidatePages(['/'], ['homepage']);
  }

  /**
   * Invalidate discount + cart + homepage + product listing caches.
   * Discounts affect cart totals, product listings, and homepage promotions.
   */
  async invalidateDiscountCache(): Promise<void> {
    await this.deleteByPatterns(
      'discounts:*',
      'cart:*',
      'products:list:*',
      'products:cursor:*',
      'products:bff:*',
    );
    await this.deleteKeys('homepage:data');
    await this.revalidatePages(['/'], ['homepage']);
  }

  /**
   * Invalidate stock-related caches (Redis + ISR pages).
   * Stock changes affect product availability on product and collection pages.
   */
  async invalidateStockCache(): Promise<void> {
    await this.deleteKeys('stock:stats');
    await this.deleteByPatterns(
      'products:list:*',
      'products:cursor:*',
      'products:bff:*',
    );
    await this.revalidatePages(
      ['/products/[slug]', '/collections/[slug]', '/'],
      ['products', 'homepage'],
    );
  }

  /**
   * Invalidate navigation-related caches (categories/subcategories).
   * Navigation appears in headers and collection filter sidebars.
   */
  async invalidateNavigationCache(): Promise<void> {
    await this.deleteByPatterns('categories:*', 'subcategories:*');
    await this.deleteKeys('homepage:data');
    await this.revalidatePages(
      ['/', '/collections/[slug]'],
      ['products', 'homepage'],
    );
  }

  /**
   * Invalidate popup cache only (no ISR revalidation needed).
   */
  async invalidatePopupCache(): Promise<void> {
    await this.deleteByPatterns('popup:*');
  }

  /**
   * Invalidate banner caches (Redis + ISR homepage).
   * Banners appear on the homepage hero and top sections.
   */
  async invalidateBannerCache(): Promise<void> {
    await this.deleteByPatterns('banners:*');
    await this.deleteKeys('homepage:data');
    await this.revalidatePages(['/'], ['homepage']);
  }

  /**
   * Invalidate attribute caches (colors, fabrics, size-charts).
   * Attributes appear in product detail pages and collection filters.
   */
  async invalidateAttributeCache(prefix: string): Promise<void> {
    await this.deleteByPatterns(`${prefix}:*`);
    await this.revalidatePages(
      ['/products/[slug]', '/collections/[slug]', '/'],
      ['products', 'homepage'],
    );
  }
}
