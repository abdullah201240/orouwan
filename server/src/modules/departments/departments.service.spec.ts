import { Test, TestingModule } from '@nestjs/testing';
import { DepartmentsService } from './departments.service';
import { PrismaService } from '../../config/prisma.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('DepartmentsService', () => {
  let service: DepartmentsService;

  const mockPrismaService = {
    department: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    employee: {
      count: jest.fn(),
    },
    designation: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DepartmentsService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<DepartmentsService>(DepartmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create department successfully', async () => {
      const createDto = {
        name: 'Engineering',
        code: 'ENG',
        description: 'Engineering Department',
      };

      mockPrismaService.department.findFirst.mockResolvedValue(null);
      mockPrismaService.department.create.mockResolvedValue({
        id: 1,
        ...createDto,
      });

      const result = await service.create(createDto);

      expect(result).toHaveProperty('id');
      expect(result.name).toBe('Engineering');
    });

    it('should throw conflict for duplicate name', async () => {
      const createDto = {
        name: 'Engineering',
        code: 'ENG',
      };

      mockPrismaService.department.findFirst.mockResolvedValue({
        id: 1,
        name: 'Engineering',
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return departments with pagination', async () => {
      const departments = [
        { id: 1, name: 'Engineering' },
        { id: 2, name: 'Sales' },
      ];

      mockPrismaService.department.findMany.mockResolvedValue(departments);
      mockPrismaService.department.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
    });

    it('should filter by status', async () => {
      mockPrismaService.department.findMany.mockResolvedValue([]);
      mockPrismaService.department.count.mockResolvedValue(0);

      await service.findAll({ status: 'active' });

      expect(mockPrismaService.department.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return department by ID', async () => {
      const department = { id: 1, name: 'Engineering' };

      mockPrismaService.department.findUnique.mockResolvedValue(department);

      const result = await service.findOne(1);

      expect(result).toEqual(department);
    });

    it('should throw not found for invalid ID', async () => {
      mockPrismaService.department.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update department', async () => {
      const updateDto = { name: 'Engineering Updated' };

      mockPrismaService.department.findUnique
        .mockResolvedValueOnce({ id: 1, departmentId: 1 })
        .mockResolvedValueOnce(null);
      mockPrismaService.department.findFirst.mockResolvedValue(null);
      mockPrismaService.department.update.mockResolvedValue({
        id: 1,
        name: 'Engineering Updated',
      });

      const result = await service.update(1, updateDto);

      expect(result.name).toBe('Engineering Updated');
    });
  });

  describe('remove', () => {
    it('should throw not found for invalid ID', async () => {
      mockPrismaService.department.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
