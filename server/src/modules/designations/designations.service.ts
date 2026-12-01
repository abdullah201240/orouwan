import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import {
  CreateDesignationDto,
  UpdateDesignationDto,
  DesignationQueryDto,
} from './dto/designation.dto';

@Injectable()
export class DesignationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDto: CreateDesignationDto) {
    const department = await this.prisma.department.findUnique({
      where: { id: createDto.departmentId },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    const existing = await this.prisma.designation.findFirst({
      where: {
        title: createDto.title,
        departmentId: createDto.departmentId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'Designation with this title already exists in the department',
      );
    }

    const codeExists = await this.prisma.designation.findUnique({
      where: { code: createDto.code },
    });

    if (codeExists) {
      throw new ConflictException('Designation code already exists');
    }

    return this.prisma.designation.create({
      data: {
        title: createDto.title,
        code: createDto.code,
        departmentId: createDto.departmentId,
        level: createDto.level,
        description: createDto.description,
        status: createDto.status || 'active',
      },
    });
  }

  async findAll(query: DesignationQueryDto) {
    const {
      search,
      status,
      departmentId,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Record<string, unknown> = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.designation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          department: { select: { id: true, name: true } },
          _count: { select: { employees: true } },
        },
      }),
      this.prisma.designation.count({ where }),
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
    const designation = await this.prisma.designation.findUnique({
      where: { id },
      include: {
        department: true,
        employees: { select: { id: true, name: true, email: true } },
      },
    });

    if (!designation) {
      throw new NotFoundException('Designation not found');
    }

    return designation;
  }

  async update(id: number, updateDto: UpdateDesignationDto) {
    await this.findOne(id);

    if (updateDto.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: updateDto.departmentId },
      });
      if (!department) {
        throw new NotFoundException('Department not found');
      }
    }

    if (updateDto.title || updateDto.code || updateDto.departmentId) {
      const deptId =
        updateDto.departmentId ||
        (await this.prisma.designation.findUnique({ where: { id } }))
          ?.departmentId;

      const existing = await this.prisma.designation.findFirst({
        where: {
          id: { not: id },
          title: updateDto.title,
          departmentId: deptId,
        },
      });

      if (existing) {
        throw new ConflictException(
          'Designation with this title already exists in the department',
        );
      }
    }

    return this.prisma.designation.update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    const employeeCount = await this.prisma.employee.count({
      where: { designationId: id },
    });

    if (employeeCount > 0) {
      throw new ConflictException(
        'Cannot delete designation with existing employees',
      );
    }

    return this.prisma.designation.delete({ where: { id } });
  }
}
