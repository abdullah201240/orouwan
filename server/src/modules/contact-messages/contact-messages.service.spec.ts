import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ContactMessagesService } from './contact-messages.service';
import { PrismaService } from '../../config/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('ContactMessagesService', () => {
  let service: ContactMessagesService;

  const mockPrisma = {
    contactMessage: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockMessage = {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    subject: 'Inquiry',
    message: 'Hello, I have a question.',
    status: 'unread',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockNotifications = {
    create: jest.fn().mockResolvedValue({}),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactMessagesService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: NotificationsService, useValue: mockNotifications },
      ],
    }).compile();

    service = module.get<ContactMessagesService>(ContactMessagesService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a contact message', async () => {
      const createDto = {
        name: 'John Doe',
        email: 'john@example.com',
        subject: 'Inquiry',
        message: 'Hello, I have a question.',
      };
      mockPrisma.contactMessage.create.mockResolvedValue(mockMessage);

      const result = await service.create(createDto);

      expect(result).toEqual(mockMessage);
      expect(mockPrisma.contactMessage.create).toHaveBeenCalledWith({
        data: createDto,
      });
    });
  });

  describe('findAll', () => {
    it('should return paginated messages', async () => {
      const messages = [mockMessage];
      mockPrisma.contactMessage.findMany.mockResolvedValue(messages);
      mockPrisma.contactMessage.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result).toEqual({
        data: messages,
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
    });

    it('should apply status filter', async () => {
      mockPrisma.contactMessage.findMany.mockResolvedValue([]);
      mockPrisma.contactMessage.count.mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 20, status: 'read' } as any);

      expect(mockPrisma.contactMessage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'read' }),
        }),
      );
    });

    it('should apply email filter', async () => {
      mockPrisma.contactMessage.findMany.mockResolvedValue([]);
      mockPrisma.contactMessage.count.mockResolvedValue(0);

      await service.findAll({
        page: 1,
        limit: 20,
        email: 'john',
      });

      expect(mockPrisma.contactMessage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            email: { contains: 'john', mode: 'insensitive' },
          }),
        }),
      );
    });

    it('should apply search filter across multiple fields', async () => {
      mockPrisma.contactMessage.findMany.mockResolvedValue([]);
      mockPrisma.contactMessage.count.mockResolvedValue(0);

      await service.findAll({
        page: 1,
        limit: 20,
        search: 'hello',
      });

      expect(mockPrisma.contactMessage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { name: { contains: 'hello', mode: 'insensitive' } },
              { email: { contains: 'hello', mode: 'insensitive' } },
              { subject: { contains: 'hello', mode: 'insensitive' } },
              { message: { contains: 'hello', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('should default to page 1 and limit 20', async () => {
      mockPrisma.contactMessage.findMany.mockResolvedValue([]);
      mockPrisma.contactMessage.count.mockResolvedValue(0);

      const result = await service.findAll({});

      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });
  });

  describe('findOne', () => {
    it('should return a message by id', async () => {
      mockPrisma.contactMessage.findUnique.mockResolvedValue(mockMessage);

      const result = await service.findOne(1);

      expect(result).toEqual(mockMessage);
      expect(mockPrisma.contactMessage.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should throw NotFoundException when message not found', async () => {
      mockPrisma.contactMessage.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a message', async () => {
      const updateDto = { status: 'read' };
      const updated = { ...mockMessage, status: 'read' };
      mockPrisma.contactMessage.findUnique.mockResolvedValue(mockMessage);
      mockPrisma.contactMessage.update.mockResolvedValue(updated);

      const result = await service.update(1, updateDto as any);

      expect(result.status).toBe('read');
      expect(mockPrisma.contactMessage.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
    });

    it('should throw NotFoundException when message not found', async () => {
      mockPrisma.contactMessage.findUnique.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should delete a message', async () => {
      mockPrisma.contactMessage.findUnique.mockResolvedValue(mockMessage);
      mockPrisma.contactMessage.delete.mockResolvedValue(mockMessage);

      await service.remove(1);

      expect(mockPrisma.contactMessage.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should throw NotFoundException when message not found', async () => {
      mockPrisma.contactMessage.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getStats', () => {
    it('should return counts by status', async () => {
      mockPrisma.contactMessage.count
        .mockResolvedValueOnce(50) // total
        .mockResolvedValueOnce(20) // unread
        .mockResolvedValueOnce(15) // read
        .mockResolvedValueOnce(10) // replied
        .mockResolvedValueOnce(5); // archived

      const result = await service.getStats();

      expect(result).toEqual({
        total: 50,
        unread: 20,
        read: 15,
        replied: 10,
        archived: 5,
      });
      expect(mockPrisma.contactMessage.count).toHaveBeenCalledTimes(5);
    });
  });
});
