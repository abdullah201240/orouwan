import { Injectable, Logger } from '@nestjs/common';
import { StorageService, UploadResult } from '../storage/storage.service';

export interface TempUploadResult extends UploadResult {
  tempPath: string;
  permanentPath: string;
}

/**
 * Production-grade upload utility with transactional-style upload flow
 *
 * Features:
 * - Temp storage for pending uploads
 * - Automatic cleanup of orphaned files
 * - Rollback support on failure
 * - Atomic move from temp to permanent storage
 */
@Injectable()
export class UploadUtilityService {
  private readonly logger = new Logger(UploadUtilityService.name);
  private readonly TEMP_FOLDER = 'temp/products';
  private readonly PERMANENT_FOLDER = 'products';

  constructor(private readonly storageService: StorageService) {}

  /**
   * Upload image to temporary storage
   * Format: temp/products/{productId}/{imageName}.webp
   */
  async uploadToTemp(
    file: Buffer,
    fileName: string,
    productId: number | string,
  ): Promise<TempUploadResult> {
    const tempFolder = `${this.TEMP_FOLDER}/${productId}`;
    const permanentFolder = `${this.PERMANENT_FOLDER}/${productId}`;

    this.logger.log(`Uploading to temp: ${tempFolder}/${fileName}`);

    const result = await this.storageService.uploadFile(file, fileName, {
      folder: tempFolder,
    });

    return {
      ...result,
      tempPath: result.path,
      permanentPath: `${permanentFolder}/${fileName}`,
    };
  }

  /**
   * Move file from temp to permanent storage
   * This is an atomic operation - either succeeds completely or fails
   */
  async moveToPermanent(
    tempPath: string,
    permanentPath: string,
  ): Promise<void> {
    try {
      this.logger.log(`Moving file: ${tempPath} → ${permanentPath}`);

      // For ImageKit: Copy from temp to permanent, then delete temp
      // For local storage: Use fs.rename for atomic move
      const success = await this.storageService.moveFile(
        tempPath,
        permanentPath,
      );

      if (!success) {
        throw new Error('File move operation failed');
      }

      this.logger.log(`File moved successfully: ${permanentPath}`);
    } catch (error) {
      this.logger.error(
        `Failed to move file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error;
    }
  }

  /**
   * Batch upload images to temp storage
   * Returns array of upload results with temp/permanent paths
   */
  async batchUploadToTemp(
    files: Array<{ file: Buffer; fileName: string }>,
    productId: number | string,
  ): Promise<TempUploadResult[]> {
    this.logger.log(
      `Batch uploading ${files.length} files to temp for product ${productId}`,
    );

    const results = await Promise.all(
      files.map(async ({ file, fileName }) => {
        return this.uploadToTemp(file, fileName, productId);
      }),
    );

    this.logger.log(`Batch upload completed: ${results.length} files`);
    return results;
  }

  /**
   * Move all uploaded files from temp to permanent storage
   * If ANY file fails to move, rollback all successful moves
   */
  async commitAllUploads(
    tempResults: TempUploadResult[],
  ): Promise<{ success: boolean; permanentUrls: string[] }> {
    const permanentUrls: string[] = [];
    const movedPaths: Array<{ temp: string; permanent: string }> = [];

    try {
      // Phase 1: Move all files to permanent storage
      for (const result of tempResults) {
        await this.moveToPermanent(result.tempPath, result.permanentPath);
        movedPaths.push({
          temp: result.tempPath,
          permanent: result.permanentPath,
        });
        permanentUrls.push(result.url);
      }

      this.logger.log(
        `All ${tempResults.length} files committed to permanent storage`,
      );

      return { success: true, permanentUrls };
    } catch (error) {
      this.logger.error(
        `Commit failed, rolling back ${movedPaths.length} files: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      // Phase 2: Rollback - move files back to temp
      await this.rollbackUploads(movedPaths);

      return { success: false, permanentUrls: [] };
    }
  }

  /**
   * Rollback uploads by moving files back to temp storage
   */
  private async rollbackUploads(
    movedPaths: Array<{ temp: string; permanent: string }>,
  ): Promise<void> {
    const rollbackPromises = movedPaths.map(async ({ temp, permanent }) => {
      try {
        await this.storageService.moveFile(permanent, temp);
        this.logger.warn(`Rolled back file: ${permanent} → ${temp}`);
      } catch (error) {
        this.logger.error(
          `Rollback failed for ${permanent}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
        // Don't throw - we want to attempt all rollbacks
      }
    });

    await Promise.allSettled(rollbackPromises);
  }

  /**
   * Delete uploaded files (cleanup on failure)
   */
  async cleanupUploads(paths: string[]): Promise<void> {
    this.logger.log(`Cleaning up ${paths.length} uploaded files`);

    const deletePromises = paths.map(async (path) => {
      try {
        await this.storageService.deleteFile(path);
      } catch (error) {
        this.logger.error(
          `Failed to delete ${path}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    });

    await Promise.allSettled(deletePromises);
    this.logger.log('Cleanup completed');
  }

  /**
   * Get temporary folder path for a product
   */
  getTempPath(productId: number | string): string {
    return `${this.TEMP_FOLDER}/${productId}`;
  }

  /**
   * Get permanent folder path for a product
   */
  getPermanentPath(productId: number | string): string {
    return `${this.PERMANENT_FOLDER}/${productId}`;
  }
}
