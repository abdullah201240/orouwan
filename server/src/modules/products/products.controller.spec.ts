import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { StorageService } from '../storage/storage.service';
import { CleanupService } from './cleanup.service';

// Helper to create a mock async iterator for parts/files
function createMockAsyncIterator<T>(
  items: T[],
): () => AsyncIterableIterator<T> {
  return () => {
    let index = 0;
    return {
      [Symbol.asyncIterator]() {
        return this;
      },
      next() {
        if (index < items.length) {
          return Promise.resolve({ value: items[index++], done: false });
        }
        return Promise.resolve({ value: undefined as any, done: true });
      },
    };
  };
}

describe('ProductsController', () => {
  let controller: ProductsController;
  let productsService: { [key: string]: jest.Mock };
  let storageService: { [key: string]: jest.Mock };
  let cleanupService: { [key: string]: jest.Mock };

  beforeEach(async () => {
    productsService = {
      create: jest.fn(),
      createDraft: jest.fn(),
      createWithImages: jest.fn(),
      uploadProductImages: jest.fn(),
      finalizeProduct: jest.fn(),
      findAll: jest.fn(),
      getStats: jest.fn(),
      getSearchIndex: jest.fn(),
      findOne: jest.fn(),
      findBySlug: jest.fn(),
      update: jest.fn(),
      updateWithImages: jest.fn(),
      remove: jest.fn(),
      getCollectionData: jest.fn(),
    };
    storageService = {
      uploadFile: jest.fn(),
      deleteFile: jest.fn(),
    };
    cleanupService = {
      manualCleanup: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: ProductsService, useValue: productsService },
        { provide: StorageService, useValue: storageService },
        { provide: CleanupService, useValue: cleanupService },
      ],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── Thin CRUD endpoints ──────────────────────────────────────────────

  describe('create', () => {
    it('delegates to productsService', async () => {
      const dto = { name: 'Product' } as any;
      productsService.create.mockResolvedValue({ id: 1 });

      const result = await controller.create(dto);

      expect(productsService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ id: 1 });
    });
  });

  describe('createDraft', () => {
    it('delegates to productsService', async () => {
      const dto = { name: 'Draft' } as any;
      productsService.createDraft.mockResolvedValue({ id: 2 });

      const result = await controller.createDraft(dto);

      expect(productsService.createDraft).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('delegates query to productsService', async () => {
      productsService.findAll.mockResolvedValue({ items: [] });
      const query = { page: 1, limit: 10 } as any;

      await controller.findAll(query);

      expect(productsService.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('getStats', () => {
    it('delegates to productsService', async () => {
      productsService.getStats.mockResolvedValue({ total: 50 });

      const result = await controller.getStats();

      expect(result).toEqual({ total: 50 });
    });
  });

  describe('getSearchIndex', () => {
    it('delegates to productsService', async () => {
      productsService.getSearchIndex.mockResolvedValue({ index: [] });

      const result = await controller.getSearchIndex();

      expect(result).toEqual({ index: [] });
    });
  });

  describe('findOne', () => {
    it('delegates to productsService', async () => {
      productsService.findOne.mockResolvedValue({ id: 1 });

      const result = await controller.findOne(1);

      expect(productsService.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('findBySlug', () => {
    it('delegates to productsService', async () => {
      productsService.findBySlug.mockResolvedValue({ slug: 'test' });

      const result = await controller.findBySlug('test');

      expect(productsService.findBySlug).toHaveBeenCalledWith('test');
    });
  });

  describe('update', () => {
    it('delegates to productsService', async () => {
      const dto = { name: 'Updated' } as any;
      productsService.update.mockResolvedValue({ id: 1 });

      const result = await controller.update(1, dto);

      expect(productsService.update).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('delegates to productsService', async () => {
      productsService.remove.mockResolvedValue(undefined);

      await controller.remove(1);

      expect(productsService.remove).toHaveBeenCalledWith(1);
    });
  });

  describe('finalizeProduct', () => {
    it('delegates to productsService', async () => {
      productsService.finalizeProduct.mockResolvedValue({ id: 1 });

      const result = await controller.finalizeProduct(1);

      expect(productsService.finalizeProduct).toHaveBeenCalledWith(1);
    });
  });

  // ─── createWithImages ─────────────────────────────────────────────────

  describe('createWithImages', () => {
    it('parses multipart and delegates to service', async () => {
      const productData = { name: 'Test Product', slug: 'test' };
      const imagesMetadata = [
        { fieldname: 'image-0', colorId: '5', sortOrder: 0 },
        { fieldname: 'image-1', colorId: '6', sortOrder: 1 },
      ];

      const parts = [
        {
          type: 'field',
          fieldname: 'productData',
          value: JSON.stringify(productData),
        },
        {
          type: 'field',
          fieldname: 'imagesMetadata',
          value: JSON.stringify(imagesMetadata),
        },
        {
          type: 'file',
          filename: 'img1.jpg',
          toBuffer: jest.fn().mockResolvedValue(Buffer.alloc(100)),
        },
        {
          type: 'file',
          filename: 'img2.jpg',
          toBuffer: jest.fn().mockResolvedValue(Buffer.alloc(100)),
        },
      ];

      const request = { parts: createMockAsyncIterator(parts) } as any;
      productsService.createWithImages.mockResolvedValue({ id: 1 });

      const result = await controller.createWithImages(request);

      expect(productsService.createWithImages).toHaveBeenCalledWith(
        productData,
        expect.arrayContaining([
          expect.objectContaining({
            fileName: 'img1.jpg',
            colorId: '5',
            sortOrder: 0,
          }),
          expect.objectContaining({
            fileName: 'img2.jpg',
            colorId: '6',
            sortOrder: 1,
          }),
        ]),
      );
    });

    it('throws when productData is missing', async () => {
      const parts = [
        {
          type: 'field',
          fieldname: 'imagesMetadata',
          value: '[]',
        },
      ];
      const request = { parts: createMockAsyncIterator(parts) } as any;

      await expect(controller.createWithImages(request)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('throws when imagesMetadata is missing', async () => {
      const parts = [
        {
          type: 'field',
          fieldname: 'productData',
          value: JSON.stringify({ name: 'Test' }),
        },
      ];
      const request = { parts: createMockAsyncIterator(parts) } as any;

      await expect(controller.createWithImages(request)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('throws when file count mismatches metadata count', async () => {
      const productData = { name: 'Test' };
      const imagesMetadata = [
        { fieldname: 'image-0', colorId: '5', sortOrder: 0 },
      ];

      const parts = [
        {
          type: 'field',
          fieldname: 'productData',
          value: JSON.stringify(productData),
        },
        {
          type: 'field',
          fieldname: 'imagesMetadata',
          value: JSON.stringify(imagesMetadata),
        },
        // No files provided
      ];
      const request = { parts: createMockAsyncIterator(parts) } as any;

      await expect(controller.createWithImages(request)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ─── getCollectionData ────────────────────────────────────────────────

  describe('getCollectionData', () => {
    it('applies defaults for missing params', async () => {
      productsService.getCollectionData.mockResolvedValue({ products: [] });

      await controller.getCollectionData(
        undefined as any,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
      );

      expect(productsService.getCollectionData).toHaveBeenCalledWith({
        slug: 'all',
        sortBy: 'createdAt',
        sortOrder: 'desc',
        take: 24,
        cursor: undefined,
        daysAgo: undefined,
      });
    });

    it('passes all provided params', async () => {
      productsService.getCollectionData.mockResolvedValue({ products: [] });

      await controller.getCollectionData(
        'mens',
        'price',
        'asc',
        '50',
        'cursor-1',
        '30',
      );

      expect(productsService.getCollectionData).toHaveBeenCalledWith({
        slug: 'mens',
        sortBy: 'price',
        sortOrder: 'asc',
        take: 50,
        cursor: 'cursor-1',
        daysAgo: 30,
      });
    });
  });

  // ─── uploadImage ──────────────────────────────────────────────────────

  describe('uploadImage', () => {
    it('uploads single file to storage', async () => {
      const buffer = Buffer.alloc(100);
      const file = {
        filename: 'product.jpg',
        toBuffer: jest.fn().mockResolvedValue(buffer),
      };
      const request = {
        file: jest.fn().mockResolvedValue(file),
      } as any;
      storageService.uploadFile.mockResolvedValue({
        url: 'http://img.com/product.jpg',
        path: '/products/product.jpg',
      });

      const result = await controller.uploadImage(request);

      expect(storageService.uploadFile).toHaveBeenCalledWith(
        buffer,
        'product.jpg',
        { folder: 'products' },
      );
      expect(result).toEqual({
        url: 'http://img.com/product.jpg',
        path: '/products/product.jpg',
      });
    });

    it('throws when no file provided', async () => {
      const request = {
        file: jest.fn().mockResolvedValue(null),
      } as any;

      await expect(controller.uploadImage(request)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  // ─── deleteImage ──────────────────────────────────────────────────────

  describe('deleteImage', () => {
    it('decodes and deletes file', async () => {
      storageService.deleteFile.mockResolvedValue(undefined);

      await controller.deleteImage('products%2Fimg.jpg');

      expect(storageService.deleteFile).toHaveBeenCalledWith(
        'products/img.jpg',
      );
    });

    it('silently ignores errors', async () => {
      storageService.deleteFile.mockRejectedValue(new Error('not found'));

      // Should not throw
      await expect(
        controller.deleteImage('products%2Fmissing.jpg'),
      ).resolves.toBeUndefined();
    });
  });

  // ─── manualCleanup ────────────────────────────────────────────────────

  describe('manualCleanup', () => {
    it('delegates to cleanupService', async () => {
      cleanupService.manualCleanup.mockResolvedValue({ cleaned: 5 });

      const result = await controller.manualCleanup();

      expect(cleanupService.manualCleanup).toHaveBeenCalled();
      expect(result).toEqual({ cleaned: 5 });
    });
  });
});
