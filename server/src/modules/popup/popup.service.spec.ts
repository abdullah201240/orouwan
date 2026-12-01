import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PopupService } from './popup.service';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { CacheInvalidationService } from '../cache-invalidation/cache-invalidation.service';

describe('PopupService', () => {
  let service: PopupService;

  const mockPrisma = {
    popup: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockStorage = {
    uploadFile: jest.fn(),
  };

  const mockRedis = {
    get: jest.fn(),
    set: jest.fn(),
  };

  const mockCacheInvalidation = {
    invalidatePopupCache: jest.fn().mockResolvedValue(undefined),
  };

  const mockPopup = {
    id: 1,
    title: 'Spring Sale',
    description: 'Get 50% off',
    image: '/popups/spring.avif',
    enabled: true,
    sortOrder: 0,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PopupService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: RedisService, useValue: mockRedis },
        { provide: CacheInvalidationService, useValue: mockCacheInvalidation },
      ],
    }).compile();

    service = module.get<PopupService>(PopupService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a popup', async () => {
      mockPrisma.popup.create.mockResolvedValue(mockPopup);

      const result = await service.create({
        title: 'Spring Sale',
        enabled: false,
      });

      expect(result).toEqual(mockPopup);
      expect(mockCacheInvalidation.invalidatePopupCache).toHaveBeenCalled();
    });

    it('should disable all other popups when enabling a new one', async () => {
      mockPrisma.popup.create.mockResolvedValue(mockPopup);

      await service.create({ title: 'Spring Sale', enabled: true });

      expect(mockPrisma.popup.updateMany).toHaveBeenCalledWith({
        where: { enabled: true },
        data: { enabled: false },
      });
    });

    it('should not disable others when creating disabled popup', async () => {
      mockPrisma.popup.create.mockResolvedValue({
        ...mockPopup,
        enabled: false,
      });

      await service.create({ title: 'Spring Sale', enabled: false });

      expect(mockPrisma.popup.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated popups', async () => {
      mockPrisma.popup.findMany.mockResolvedValue([mockPopup]);
      mockPrisma.popup.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockPopup]);
      expect(result.total).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('should apply enabled filter', async () => {
      mockPrisma.popup.findMany.mockResolvedValue([]);
      mockPrisma.popup.count.mockResolvedValue(0);

      await service.findAll({ enabled: true, page: 1, limit: 10 });

      expect(mockPrisma.popup.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ enabled: true }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a popup by id', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue(mockPopup);

      const result = await service.findOne(1);

      expect(result).toEqual(mockPopup);
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a popup', async () => {
      const updateDto = { title: 'Updated Popup' };
      const updated = { ...mockPopup, title: 'Updated Popup' };
      mockPrisma.popup.findUnique.mockResolvedValue(mockPopup);
      mockPrisma.popup.update.mockResolvedValue(updated);

      const result = await service.update(1, updateDto);

      expect(result.title).toBe('Updated Popup');
      expect(mockCacheInvalidation.invalidatePopupCache).toHaveBeenCalled();
    });

    it('should disable others when enabling popup', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue({
        ...mockPopup,
        enabled: false,
      });
      mockPrisma.popup.update.mockResolvedValue({
        ...mockPopup,
        enabled: true,
      });

      await service.update(1, { enabled: true });

      expect(mockPrisma.popup.updateMany).toHaveBeenCalledWith({
        where: { enabled: true, id: { not: 1 } },
        data: { enabled: false },
      });
    });

    it('should throw NotFoundException when popup not found', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a popup', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue(mockPopup);
      mockPrisma.popup.delete.mockResolvedValue(mockPopup);

      await service.remove(1);

      expect(mockPrisma.popup.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockCacheInvalidation.invalidatePopupCache).toHaveBeenCalled();
    });

    it('should throw NotFoundException when popup not found', async () => {
      mockPrisma.popup.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getActivePopup', () => {
    it('should return cached active popup', async () => {
      const mockPopupJson = {
        ...mockPopup,
        createdAt: mockPopup.createdAt.toISOString(),
        updatedAt: mockPopup.updatedAt.toISOString(),
      };
      mockRedis.get.mockResolvedValue(JSON.stringify(mockPopupJson));

      const result = await service.getActivePopup();

      expect(result).toEqual(mockPopupJson);
      expect(mockPrisma.popup.findFirst).not.toHaveBeenCalled();
    });

    it('should query database when not cached', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.popup.findFirst.mockResolvedValue(mockPopup);

      const result = await service.getActivePopup();

      expect(result).toEqual(mockPopup);
      expect(mockRedis.set).toHaveBeenCalled();
    });

    it('should return null when no active popup', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockPrisma.popup.findFirst.mockResolvedValue(null);

      const result = await service.getActivePopup();

      expect(result).toBeNull();
      expect(mockRedis.set).toHaveBeenCalled();
    });
  });

  describe('uploadImage', () => {
    it('should upload an image and return url/path', async () => {
      mockStorage.uploadFile.mockResolvedValue({
        url: 'https://cdn.example.com/popups/test.jpg',
        path: 'popups/test.jpg',
      });

      const result = await service.uploadImage(Buffer.from('test'), 'test.jpg');

      expect(result.url).toBe('https://cdn.example.com/popups/test.jpg');
      expect(result.path).toBe('popups/test.jpg');
      expect(mockStorage.uploadFile).toHaveBeenCalledWith(
        expect.any(Buffer),
        'test.jpg',
        { folder: 'popups' },
      );
    });
  });
});
