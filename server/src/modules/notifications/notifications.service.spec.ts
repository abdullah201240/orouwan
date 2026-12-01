import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../../config/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const mockNotification = {
    id: 'n1-uuid',
    title: 'New Order',
    message: 'Order placed',
    type: 'new_order',
    isRead: false,
    readAt: null,
    link: '/orders/1',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deletedAt: null,
  };

  const mockPrisma = {
    notification: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a notification and push it to the sse stream', async () => {
      mockPrisma.notification.create.mockResolvedValue(mockNotification);

      const ssePromise = new Promise((resolve) => {
        service.sseStream$.subscribe((n) => {
          resolve(n);
        });
      });

      const result = await service.create({
        title: 'New Order',
        message: 'Order placed',
        type: 'new_order',
        link: '/orders/1',
      });

      expect(mockPrisma.notification.create).toHaveBeenCalledWith({
        data: {
          title: 'New Order',
          message: 'Order placed',
          type: 'new_order',
          link: '/orders/1',
        },
      });
      expect(result).toEqual(mockNotification);

      const sseResult = await ssePromise;
      expect(sseResult).toEqual(mockNotification);
    });
  });

  describe('findAll', () => {
    it('should return paginated notifications and unread counts', async () => {
      mockPrisma.notification.findMany.mockResolvedValue([mockNotification]);
      mockPrisma.notification.count
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([mockNotification]);
      expect(result.total).toBe(1);
      expect(result.unreadCount).toBe(1);
      expect(result.page).toBe(1);
      expect(mockPrisma.notification.findMany).toHaveBeenCalled();
    });
  });

  describe('markAsRead', () => {
    it('should mark a notification as read', async () => {
      const updated = { ...mockNotification, isRead: true, readAt: new Date() };
      mockPrisma.notification.update.mockResolvedValue(updated);

      const result = await service.markAsRead('n1-uuid');

      expect(mockPrisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'n1-uuid' },
        data: {
          isRead: true,
          readAt: expect.any(Date),
        },
      });
      expect(result.isRead).toBe(true);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all unread notifications as read', async () => {
      mockPrisma.notification.updateMany.mockResolvedValue({ count: 5 });

      const result = await service.markAllAsRead();

      expect(mockPrisma.notification.updateMany).toHaveBeenCalledWith({
        where: { isRead: false, deletedAt: null },
        data: {
          isRead: true,
          readAt: expect.any(Date),
        },
      });
      expect(result.count).toBe(5);
    });
  });

  describe('remove', () => {
    it('should soft delete a notification', async () => {
      mockPrisma.notification.update.mockResolvedValue({
        ...mockNotification,
        deletedAt: new Date(),
      });

      await service.remove('n1-uuid');

      expect(mockPrisma.notification.update).toHaveBeenCalledWith({
        where: { id: 'n1-uuid' },
        data: {
          deletedAt: expect.any(Date),
        },
      });
    });
  });
});
