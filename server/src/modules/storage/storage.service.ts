import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { mkdir, writeFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { join, resolve, sep } from 'path';
import ImageKit from 'imagekit';
import { ConfigService } from '@nestjs/config';
import { EnvironmentConfig } from '../../config/env.config';

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'avif',
  'gif',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

export interface UploadResult {
  url: string;
  path: string;
  filePath?: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly uploadDir: string;
  private readonly baseUrl: string;
  private readonly imagekit: ImageKit | null = null;
  private readonly useImageKit: boolean = false;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir = process.env.UPLOAD_DIR || join(process.cwd(), 'uploads');
    this.baseUrl = process.env.BASE_URL || 'http://localhost:8000';

    // Initialize ImageKit if credentials are provided
    const envConfig = this.configService.get<EnvironmentConfig>('env');
    if (
      envConfig?.imagekitPrivateKey &&
      envConfig?.imagekitPublicKey &&
      envConfig?.imagekitUrlEndpoint
    ) {
      this.imagekit = new ImageKit({
        publicKey: envConfig.imagekitPublicKey,
        privateKey: envConfig.imagekitPrivateKey,
        urlEndpoint: envConfig.imagekitUrlEndpoint,
      });
      this.logger.log('ImageKit initialized successfully');
    } else {
      this.logger.log('ImageKit not configured, using local storage');
    }
  }

  async uploadFile(
    file: Buffer,
    fileName: string,
    options?: {
      folder?: string;
      mimeType?: string;
    },
  ): Promise<UploadResult> {
    const ext = this.validateUpload(file, fileName, options?.mimeType);
    const folder = options?.folder || 'uploads';

    // Use ImageKit if configured
    if (this.imagekit) {
      return this.uploadToImageKit(file, ext, folder);
    }

    // Fallback to local storage
    return this.uploadToLocal(file, ext, folder);
  }

  private validateUpload(
    file: Buffer,
    fileName: string,
    mimeType?: string,
  ): string {
    if (!fileName || fileName.includes('\0')) {
      throw new BadRequestException('Invalid file name');
    }

    const parts = fileName.split('.');
    if (parts.length < 2) {
      throw new BadRequestException('Invalid file name: missing extension');
    }

    const ext = parts.pop()!.toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        `Unsupported file extension: .${ext}. Allowed extensions: jpg, jpeg, png, webp, avif, gif`,
      );
    }

    if (mimeType) {
      const normalizedMime = mimeType.toLowerCase().split(';')[0].trim();
      if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
        throw new BadRequestException(
          `Unsupported file MIME type: ${normalizedMime}`,
        );
      }
    }

    if (!Buffer.isBuffer(file) || file.length < 4) {
      throw new BadRequestException('Invalid or empty file buffer');
    }

    if (!this.hasValidImageMagicBytes(file)) {
      throw new BadRequestException(
        'Invalid image file content: file signature does not match an allowed image format',
      );
    }

    return ext;
  }

  private hasValidImageMagicBytes(buffer: Buffer): boolean {
    // JPEG: FF D8 FF
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return true;
    }

    // PNG: 89 50 4E 47
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return true;
    }

    // GIF: 47 49 46 38 ("GIF8")
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38
    ) {
      return true;
    }

    // WebP: RIFF....WEBP
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }

    // AVIF: ....ftyp (ISO Base Media File Format box)
    if (
      buffer.length >= 12 &&
      buffer.subarray(4, 8).toString('ascii') === 'ftyp'
    ) {
      return true;
    }

    return false;
  }

  private resolveContainedPath(relativePath: string): string {
    if (!relativePath || relativePath.includes('\0')) {
      throw new BadRequestException('Invalid file path');
    }

    const normalized = relativePath.replace(/\\/g, '/');
    const segments = normalized.split('/');
    if (
      normalized.includes('..') ||
      segments.includes('..') ||
      normalized.startsWith('/')
    ) {
      throw new BadRequestException(
        'Invalid file path: path traversal is not allowed',
      );
    }

    const resolvedUploadDir = resolve(this.uploadDir);
    const resolvedTarget = resolve(resolvedUploadDir, normalized);

    if (!resolvedTarget.startsWith(resolvedUploadDir + sep)) {
      throw new BadRequestException(
        'Invalid file path: outside upload directory',
      );
    }

    return resolvedTarget;
  }

  private async uploadToImageKit(
    file: Buffer,
    ext: string,
    folder: string,
  ): Promise<UploadResult> {
    try {
      const uniqueName = `${uuidv4()}.${ext}`;

      const result = await this.imagekit!.upload({
        file: file,
        fileName: uniqueName,
        folder: `/${folder}`,
        useUniqueFileName: false,
      });

      this.logger.log(`File uploaded to ImageKit: ${result.url}`);

      return {
        url: result.url,
        path: result.fileId,
        filePath: result.filePath,
      };
    } catch (error) {
      this.logger.error(
        `ImageKit upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      // Fallback to local storage if ImageKit fails
      return this.uploadToLocal(file, ext, folder);
    }
  }

  private async uploadToLocal(
    file: Buffer,
    ext: string,
    folder: string,
  ): Promise<UploadResult> {
    const dir = this.resolveContainedPath(folder);

    await mkdir(dir, { recursive: true });

    const uniqueName = `${uuidv4()}.${ext}`;
    const filePath = this.resolveContainedPath(join(folder, uniqueName));

    await writeFile(filePath, file);

    const url = `${this.baseUrl}/uploads/${folder}/${uniqueName}`;

    this.logger.log(`File uploaded locally: ${url}`);

    return {
      url,
      path: join(folder, uniqueName),
      filePath: join(folder, uniqueName),
    };
  }

  async deleteFile(filePath: string): Promise<void> {
    if (!filePath || filePath.includes('\0') || filePath.includes('..')) {
      throw new BadRequestException(
        'Invalid file path: path traversal is not allowed',
      );
    }

    // If filePath looks like an ImageKit fileId (UUID format), delete from ImageKit
    if (this.imagekit && this.isImageKitFileId(filePath)) {
      try {
        await this.imagekit.deleteFile(filePath);
        this.logger.log(`File deleted from ImageKit: ${filePath}`);
      } catch (error) {
        this.logger.error(
          `ImageKit delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
      return;
    }

    // Fallback to local file deletion with strict containment check
    const fullPath = this.resolveContainedPath(filePath);

    if (existsSync(fullPath)) {
      await unlink(fullPath);
      this.logger.log(`File deleted locally: ${filePath}`);
    }
  }

  /**
   * Move file from one location to another
   * For ImageKit: Copy to new location, then delete old
   * For local: Use rename for atomic move
   */
  async moveFile(fromPath: string, toPath: string): Promise<boolean> {
    try {
      // If using ImageKit
      if (this.imagekit && this.isImageKitFileId(fromPath)) {
        return await this.moveImageKitFile(fromPath, toPath);
      }

      // Local storage: atomic rename
      const { rename } = await import('fs/promises');
      const fromFullPath = join(this.uploadDir, fromPath);
      const toDir = join(
        this.uploadDir,
        toPath.split('/').slice(0, -1).join('/'),
      );
      const toFullPath = join(this.uploadDir, toPath);

      // Create target directory if it doesn't exist
      await mkdir(toDir, { recursive: true });

      // Atomic move
      await rename(fromFullPath, toFullPath);
      this.logger.log(`File moved locally: ${fromPath} → ${toPath}`);
      return true;
    } catch (error) {
      this.logger.error(
        `File move failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return false;
    }
  }

  /**
   * Move file in ImageKit (copy + delete)
   */
  private async moveImageKitFile(
    fromFileId: string,
    toPath: string,
  ): Promise<boolean> {
    try {
      // Step 1: Get file details
      const fileDetails = await this.imagekit!.getFileDetails(fromFileId);

      // Step 2: Download file buffer
      const response = await fetch(fileDetails.url);
      const buffer = Buffer.from(await response.arrayBuffer());

      // Step 3: Upload to new location
      const fileName = toPath.split('/').pop() || 'file';
      const folder = toPath.split('/').slice(0, -1).join('/') || 'products';

      const uploadResult = await this.imagekit!.upload({
        file: buffer,
        fileName: fileName,
        folder: `/${folder}`,
        useUniqueFileName: false,
      });

      // Step 4: Delete old file
      await this.imagekit!.deleteFile(fromFileId);

      this.logger.log(
        `ImageKit file moved: ${fromFileId} → ${uploadResult.filePath}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `ImageKit file move failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return false;
    }
  }

  private isImageKitFileId(filePath: string): boolean {
    // ImageKit fileIds are typically UUIDs or specific format
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    // Check if it's a UUID or doesn't have an extension (ImageKit IDs usually don't have dots like file paths)
    return (
      uuidRegex.test(filePath) ||
      (!filePath.includes('.') && filePath.length > 20)
    );
  }

  getBaseUrl(): string {
    // If using ImageKit, return the ImageKit URL endpoint
    const envConfig = this.configService.get<EnvironmentConfig>('env');
    if (envConfig?.imagekitUrlEndpoint) {
      return envConfig.imagekitUrlEndpoint;
    }
    return this.baseUrl;
  }

  isUsingImageKit(): boolean {
    return this.imagekit !== null;
  }

  formatImageUrl(
    image: string | null,
    storagePathOrId: string | null,
  ): string | null {
    if (!image && !storagePathOrId) return null;

    // If image is already a full URL, trust it
    if (
      image &&
      (image.startsWith('http://') || image.startsWith('https://'))
    ) {
      // If it's an ImageKit URL, it's already correct
      if (image.includes('ik.imagekit.io')) {
        return image;
      }

      // If we are using ImageKit now but the image is a local URL,
      // and we have a storage path (filePath), we should try to rebase it.
      // But for now, returning the original image is safer if it's full.
      return image;
    }

    const baseUrl = this.getBaseUrl();
    const isImageKit = this.isUsingImageKit();

    if (storagePathOrId) {
      const cleanPath = storagePathOrId.replace(/\\/g, '/');

      if (isImageKit) {
        // If we are using ImageKit, storagePathOrId might be the fileId (UUID)
        // or it might be the filePath.
        // If it's a UUID, we can't easily reconstruct the URL without the filePath.
        // This is why we should return the 'image' field (full URL) if available.
        if (image && image.includes('ik.imagekit.io')) return image;

        // If it doesn't look like a path (no extension), it's likely a fileId
        if (!cleanPath.includes('.')) {
          // We can't reconstruct from fileId alone.
          return image;
        }

        return `${baseUrl}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
      } else {
        // Local storage uses /uploads/ prefix
        return `${baseUrl}/uploads/${cleanPath}`;
      }
    }

    return image;
  }
}
