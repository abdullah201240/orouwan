import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { DesignationsService } from './designations.service';
import { PrismaService } from '../../config/prisma.service';

describe('DesignationsService', () => {
  let service: DesignationsService;

  const mockPrisma = {
    designation: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    department: {
      findUnique: jest.fn(),
    },
    employee: {
      count: jest.fn(),
    },
  };

  const mockDepartment = { id: 1, name: 'Engineering' };

  const mockDesignation = {
    id: 1,
    title: 'Senior Developer',
    code: 'SR-DEV',
    departmentId: 1,
    level: 3,
    description: 'Senior developer role',
    status: 'active',
    department: mockDepartment,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DesignationsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<DesignationsService>(DesignationsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('should create a designation', async () => {
      const createDto = {
        title: 'Senior Developer',
        code: 'SR-DEV',
        departmentId: 1,
        level: 3,
        description: 'Senior developer role',
      };
      mockPrisma.department.findUnique.mockResolvedValue(mockDepartment);
      mockPrisma.designation.findFirst.mockResolvedValue(null);
      mockPrisma.designation.findUnique.mockResolvedValue(null);
      mockPrisma.designation.create.mockResolvedValue(mockDesignation);

      const result = await service.create(createDto as any);

      expect(result).toEqual(mockDesignation);
      expect(mockPrisma.designation.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Senior Developer',
          code: 'SR-DEV',
          departmentId: 1,
          status: 'active',
        }),
      });
    });

    it('should throw NotFoundException when department not found', async () => {
      mockPrisma.department.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ departmentId: 999, title: 'Test', code: 'T1' } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when title already exists in department', async () => {
      mockPrisma.department.findUnique.mockResolvedValue(mockDepartment);
      mockPrisma.designation.findFirst.mockResolvedValue(mockDesignation);

      await expect(
        service.create({
          title: 'Senior Developer',
          code: 'NEW-CODE',
          departmentId: 1,
        } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException when code already exists', async () => {
      mockPrisma.department.findUnique.mockResolvedValue(mockDepartment);
      mockPrisma.designation.findFirst.mockResolvedValue(null);
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);

      await expect(
        service.create({
          title: 'New Title',
          code: 'SR-DEV',
          departmentId: 1,
        } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated designations', async () => {
      const items = [mockDesignation];
      mockPrisma.designation.findMany.mockResolvedValue(items);
      mockPrisma.designation.count.mockResolvedValue(1);

      const result = await service.findAll({
        page: 1,
        limit: 10,
      });

      expect(result.data).toEqual(items);
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should apply search filter', async () => {
      mockPrisma.designation.findMany.mockResolvedValue([]);
      mockPrisma.designation.count.mockResolvedValue(0);

      await service.findAll({ search: 'dev', page: 1, limit: 10 });

      expect(mockPrisma.designation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.arrayContaining([
              { title: { contains: 'dev', mode: 'insensitive' } },
              { code: { contains: 'dev', mode: 'insensitive' } },
            ]),
          }),
        }),
      );
    });

    it('should apply status filter', async () => {
      mockPrisma.designation.findMany.mockResolvedValue([]);
      mockPrisma.designation.count.mockResolvedValue(0);

      await service.findAll({ status: 'active', page: 1, limit: 10 } as any);

      expect(mockPrisma.designation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });

    it('should not filter status when status is all', async () => {
      mockPrisma.designation.findMany.mockResolvedValue([]);
      mockPrisma.designation.count.mockResolvedValue(0);

      await service.findAll({ status: 'all', page: 1, limit: 10 } as any);

      const call = mockPrisma.designation.findMany.mock.calls[0][0];
      expect(call.where.status).toBeUndefined();
    });

    it('should apply departmentId filter', async () => {
      mockPrisma.designation.findMany.mockResolvedValue([]);
      mockPrisma.designation.count.mockResolvedValue(0);

      await service.findAll({ departmentId: 1, page: 1, limit: 10 });

      expect(mockPrisma.designation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ departmentId: 1 }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return a designation by id', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);

      const result = await service.findOne(1);

      expect(result).toEqual(mockDesignation);
      expect(mockPrisma.designation.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          department: true,
          employees: { select: { id: true, name: true, email: true } },
        },
      });
    });

    it('should throw NotFoundException when not found', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a designation', async () => {
      const updateDto = { title: 'Updated Title' };
      const updated = { ...mockDesignation, title: 'Updated Title' };

      mockPrisma.designation.findUnique
        .mockResolvedValueOnce(mockDesignation) // findOne call
        .mockResolvedValueOnce(mockDesignation); // departmentId lookup
      mockPrisma.designation.findFirst.mockResolvedValue(null);
      mockPrisma.designation.update.mockResolvedValue(updated);

      const result = await service.update(1, updateDto);

      expect(result.title).toBe('Updated Title');
    });

    it('should throw NotFoundException when designation not found', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(null);

      await expect(service.update(999, {} as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when new department not found', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);
      mockPrisma.department.findUnique.mockResolvedValue(null);

      await expect(
        service.update(1, { departmentId: 999 } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when title already exists in department', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);
      mockPrisma.designation.findFirst.mockResolvedValue({
        id: 2,
        title: 'Senior Developer',
      });

      await expect(
        service.update(1, { title: 'Senior Developer' } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should delete a designation with no employees', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);
      mockPrisma.employee.count.mockResolvedValue(0);
      mockPrisma.designation.delete.mockResolvedValue(mockDesignation);

      const result = await service.remove(1);

      expect(result).toEqual(mockDesignation);
    });

    it('should throw ConflictException when designation has employees', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(mockDesignation);
      mockPrisma.employee.count.mockResolvedValue(5);

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException when designation not found', async () => {
      mockPrisma.designation.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
