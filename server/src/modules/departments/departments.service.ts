import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import {
  CreateDepartmentDto,
  UpdateDepartmentDto,
  DepartmentQueryDto,
} from './dto/department.dto';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDto: CreateDepartmentDto) {
    const existing = await this.prisma.department.findFirst({
      where: { OR: [{ name: createDto.name }, { code: createDto.code }] },
    });

    if (existing) {
      throw new ConflictException(
        'Department with this name or code already exists',
      );
    }

    return this.prisma.department.create({
      data: {
        name: createDto.name,
        code: createDto.code,
        description: createDto.description,
        status: createDto.status || 'active',
      },
    });
  }

  async findAll(query: DepartmentQueryDto) {
    const {
      search,
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.department.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { employees: true, designations: true } },
        },
      }),
      this.prisma.department.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        employees: { select: { id: true, name: true } },
        designations: { select: { id: true, title: true } },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    return department;
  }

  async update(id: number, updateDto: UpdateDepartmentDto) {
    await this.findOne(id);

    if (updateDto.name || updateDto.code) {
      const existing = await this.prisma.department.findFirst({
        where: {
          id: { not: id },
          OR: [
            updateDto.name ? { name: updateDto.name } : {},
            updateDto.code ? { code: updateDto.code } : {},
          ],
        },
      });

      if (existing) {
        throw new ConflictException(
          'Department with this name or code already exists',
        );
      }
    }

    return this.prisma.department.update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    const employeeCount = await this.prisma.employee.count({
      where: { departmentId: id },
    });
    const designationCount = await this.prisma.designation.count({
      where: { departmentId: id },
    });

    if (employeeCount > 0 || designationCount > 0) {
      throw new ConflictException(
        'Cannot delete department with existing employees or designations',
      );
    }

    return this.prisma.department.delete({ where: { id } });
  }
}
