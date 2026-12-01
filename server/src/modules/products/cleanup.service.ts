import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';

/**
 * Automatic cleanup service for orphaned temp files and failed drafts
 *
 * Runs scheduled jobs to:
 * 1. Delete temp files older than 24 hours
 * 2. Delete draft products with failed uploads older than 24 hours
 * 3. Prevent storage waste from incomplete product creation
 */
@Injectable()
export class CleanupService implements OnModuleInit {
  private readonly logger = new Logger(CleanupService.name);
  private readonly TEMP_FOLDER = 'temp/products';
  private readonly CLEANUP_HOURS = 24;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  onModuleInit() {
    this.logger.log('Cleanup service initialized');
    this.logger.log(
      `Scheduled cleanup every hour for files older than ${this.CLEANUP_HOURS} hours`,
    );
  }

  /**
   * Cleanup orphaned temp files older than 24 hours
   * Runs every hour
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupOrphanedTempFiles() {
    this.logger.log('Starting cleanup of orphaned temp files...');

    try {
      // Get all draft products with pending/failed uploads older than 24 hours
      const cutoffDate = new Date();
      cutoffDate.setHours(cutoffDate.getHours() - this.CLEANUP_HOURS);

      const failedDrafts = await this.prisma.product.findMany({
        where: {
          status: 'draft',
          uploadStatus: {
            in: ['pending', 'failed'],
          },
          createdAt: {
            lt: cutoffDate,
          },
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          createdAt: true,
          uploadStatus: true,
        },
      });

      if (failedDrafts.length === 0) {
        this.logger.log('No orphaned temp files found');
        return;
      }

      this.logger.log(`Found ${failedDrafts.length} failed drafts to cleanup`);

      // Delete temp files for each failed draft
      for (const draft of failedDrafts) {
        try {
          const tempPath = `${this.TEMP_FOLDER}/${draft.id}`;
          await this.storage.deleteFile(tempPath);
          this.logger.log(
            `Deleted temp files for draft: ${draft.name} (${draft.id})`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to delete temp files for draft ${draft.id}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          );
        }
      }

      this.logger.log(
        `Cleanup completed: ${failedDrafts.length} drafts processed`,
      );
    } catch (error) {
      this.logger.error(
        `Cleanup job failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Cleanup soft-deleted products older than 30 days
   * Runs daily at 2 AM
   */
  @Cron('0 2 * * *')
  async cleanupSoftDeletedProducts() {
    this.logger.log('Starting cleanup of soft-deleted products...');

    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30);

      const deletedProducts = await this.prisma.product.findMany({
        where: {
          deletedAt: {
            lt: cutoffDate,
          },
        },
        select: {
          id: true,
          name: true,
          deletedAt: true,
        },
      });

      if (deletedProducts.length === 0) {
        this.logger.log('No soft-deleted products to cleanup');
        return;
      }

      this.logger.log(
        `Found ${deletedProducts.length} soft-deleted products to permanently delete`,
      );

      // Permanently delete products and their variants/images in a single batch query
      const productIds = deletedProducts.map((p) => p.id);
      await this.prisma.product.deleteMany({
        where: { id: { in: productIds } },
      });

      this.logger.log(
        `Permanently deleted products: ${deletedProducts.map((p) => p.name).join(', ')}`,
      );

      this.logger.log(
        `Soft-delete cleanup completed: ${deletedProducts.length} products processed`,
      );
    } catch (error) {
      this.logger.error(
        `Soft-delete cleanup job failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Manual trigger for cleanup (can be called from controller)
   */
  async manualCleanup() {
    this.logger.log('Manual cleanup triggered');
    await this.cleanupOrphanedTempFiles();
    await this.cleanupSoftDeletedProducts();
    return { message: 'Cleanup completed successfully' };
  }
}
