import { Test, TestingModule } from '@nestjs/testing';
import { EmployeesService } from './employees.service';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('EmployeesService', () => {
  let service: EmployeesService;

  const mockPrismaService = {
    employee: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  const mockStorageService = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
    formatImageUrl: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: 'BullQueue_email-queue', useValue: { add: jest.fn() } },
      ],
    }).compile();

    service = module.get<EmployeesService>(EmployeesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create employee successfully', async () => {
      const createDto = {
        name: 'John Doe',
        email: 'john@test.com',
      };

      mockPrismaService.employee.findUnique.mockResolvedValue(null);
      mockPrismaService.employee.create.mockResolvedValue({
        id: '1',
        ...createDto,
      });

      const result = await service.create(createDto);

      expect(result).toHaveProperty('id');
      expect(result.name).toBe('John Doe');
    });

    it('should throw conflict for existing email', async () => {
      const createDto = {
        name: 'John Doe',
        email: 'john@test.com',
      };

      mockPrismaService.employee.findUnique.mockResolvedValue({
        id: '1',
        email: 'john@test.com',
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return employees with pagination', async () => {
      const employees = [
        { id: '1', name: 'John Doe' },
        { id: '2', name: 'Jane Doe' },
      ];

      mockPrismaService.employee.findMany.mockResolvedValue(employees);
      mockPrismaService.employee.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.meta).toMatchObject({
        total: 2,
        page: 1,
        limit: 10,
      });
    });

    it('should filter by status', async () => {
      mockPrismaService.employee.findMany.mockResolvedValue([]);
      mockPrismaService.employee.count.mockResolvedValue(0);

      await service.findAll({ status: 'active' });

      expect(mockPrismaService.employee.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'active' }),
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return employee by ID', async () => {
      const employee = { id: '1', name: 'John Doe' };

      mockPrismaService.employee.findUnique.mockResolvedValue(employee);

      const result = await service.findOne('1');

      expect(result).toEqual(employee);
    });

    it('should throw not found for invalid ID', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(service.findOne('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update employee', async () => {
      const updateDto = { name: 'John Updated' };

      mockPrismaService.employee.findUnique.mockResolvedValueOnce({ id: '1' });
      mockPrismaService.employee.update.mockResolvedValue({
        id: '1',
        name: 'John Updated',
      });

      const result = await service.update('1', updateDto);

      expect(result.name).toBe('John Updated');
    });
  });

  describe('remove', () => {
    it('should mark employee as resigned', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({ id: '1' });
      mockPrismaService.employee.update.mockResolvedValue({
        id: '1',
        status: 'resigned',
      });

      const result = await service.remove('1');

      expect(result).toHaveProperty('message');
    });
  });
});
