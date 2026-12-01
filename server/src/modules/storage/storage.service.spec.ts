import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtempSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;
  let tempUploadDir: string;
  const originalUploadDir = process.env.UPLOAD_DIR;

  beforeEach(() => {
    tempUploadDir = mkdtempSync(join(tmpdir(), 'orouwan-storage-test-'));
    process.env.UPLOAD_DIR = tempUploadDir;

    const mockConfigService = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;

    service = new StorageService(mockConfigService);
  });

  afterEach(() => {
    if (originalUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = originalUploadDir;
    }
    rmSync(tempUploadDir, { recursive: true, force: true });
  });

  describe('deleteFile', () => {
    it('deletes a valid file inside uploadDir', async () => {
      const folder = join(tempUploadDir, 'products');
      mkdirSync(folder, { recursive: true });
      const target = join(folder, 'sample.jpg');
      writeFileSync(target, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));

      await service.deleteFile('products/sample.jpg');

      expect(existsSync(target)).toBe(false);
    });

    it.each([
      '../outside.txt',
      'products/../../etc/passwd',
      '..\\outside.txt',
      'products/file\0.jpg',
      '/etc/passwd',
      '',
    ])('rejects path traversal or invalid path: %s', async (badPath) => {
      await expect(service.deleteFile(badPath)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('uploadFile', () => {
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const gifBuf = Buffer.from('GIF89a\x01\x00\x01\x00', 'ascii');
    const webpBuf = Buffer.concat([
      Buffer.from('RIFF', 'ascii'),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from('WEBP', 'ascii'),
      Buffer.from([0x56, 0x50, 0x38, 0x20]),
    ]);
    const avifBuf = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x1c]),
      Buffer.from('ftypavif', 'ascii'),
    ]);

    it.each([
      ['photo.jpg', 'image/jpeg', jpegBuf],
      ['photo.jpeg', 'image/jpeg', jpegBuf],
      ['photo.png', 'image/png', pngBuf],
      ['anim.gif', 'image/gif', gifBuf],
      ['photo.webp', 'image/webp', webpBuf],
      ['photo.avif', 'image/avif', avifBuf],
    ])(
      'accepts valid image %s with matching magic bytes',
      async (fileName, mimeType, buffer) => {
        const result = await service.uploadFile(buffer, fileName, {
          folder: 'products',
          mimeType,
        });

        expect(result.url).toContain('/uploads/products/');
        expect(existsSync(join(tempUploadDir, result.path))).toBe(true);
      },
    );

    it.each(['payload.html', 'xss.svg', 'script.js', 'shell.php', 'noext'])(
      'rejects disallowed extension: %s',
      async (fileName) => {
        await expect(
          service.uploadFile(jpegBuf, fileName, { folder: 'products' }),
        ).rejects.toThrow(BadRequestException);
      },
    );

    it.each(['text/html', 'image/svg+xml', 'application/javascript'])(
      'rejects disallowed MIME type: %s',
      async (mimeType) => {
        await expect(
          service.uploadFile(jpegBuf, 'photo.jpg', {
            folder: 'products',
            mimeType,
          }),
        ).rejects.toThrow(BadRequestException);
      },
    );

    it('rejects non-image content spoofed with .jpg extension', async () => {
      const htmlPayload = Buffer.from('<script>alert(1)</script>', 'utf8');

      await expect(
        service.uploadFile(htmlPayload, 'spoofed.jpg', {
          folder: 'products',
          mimeType: 'image/jpeg',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects path traversal in folder option', async () => {
      await expect(
        service.uploadFile(jpegBuf, 'photo.jpg', {
          folder: '../../outside',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
