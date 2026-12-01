import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../config/prisma.service';
import { StorageService } from '../storage/storage.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeQueryDto,
} from './dto/employee.dto';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue('email-queue') private readonly emailQueue: Queue,
  ) {}

  private generateTemporaryPassword(): string {
    return crypto.randomBytes(9).toString('base64url');
  }

  async create(createDto: CreateEmployeeDto) {
    const existing = await this.prisma.employee.findUnique({
      where: { email: createDto.email },
    });

    if (existing) {
      throw new ConflictException('Employee with this email already exists');
    }

    if (createDto.designationId) {
      const designation = await this.prisma.designation.findUnique({
        where: { id: createDto.designationId },
      });
      if (!designation) {
        throw new NotFoundException('Designation not found');
      }
    }

    if (createDto.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: createDto.departmentId },
      });
      if (!department) {
        throw new NotFoundException('Department not found');
      }
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    const employee = await this.prisma.employee.create({
      data: {
        name: createDto.name,
        email: createDto.email,
        phone: createDto.phone,
        password: hashedPassword,
        designationId: createDto.designationId,
        departmentId: createDto.departmentId,
        status: createDto.status || 'active',
        joinDate: createDto.joinDate ? new Date(createDto.joinDate) : undefined,
        address: createDto.address,
        emergencyContact: createDto.emergencyContact,
        notes: createDto.notes,
        mustChangePassword: true,
      },
      omit: { password: true },
    });

    // ✅ SEND WELCOME EMAIL TO NEW EMPLOYEE (via queue)
    await this.emailQueue.add(
      'employee-welcome',
      {
        data: {
          email: employee.email,
          name: employee.name,
          password: temporaryPassword,
          loginUrl: `${process.env.ADMIN_URL || 'http://localhost:3001'}/login`,
          department: createDto.departmentId || undefined,
          designation: createDto.designationId || undefined,
        },
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    );

    return employee;
  }

  async findAll(query: EmployeeQueryDto) {
    const {
      search,
      status,
      departmentId,
      designationId,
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

    if (designationId) {
      where.designationId = designationId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          image: true,
          imageKitId: true,
          joinDate: true,
          mustChangePassword: true,
          department: { select: { id: true, name: true } },
          designation: { select: { id: true, title: true } },
          createdAt: true,
        },
      }),
      this.prisma.employee.count({ where }),
    ]);

    const formattedData = data.map((emp) => ({
      ...emp,
      image: this.storage.formatImageUrl(emp.image, emp.imageKitId),
    }));

    return {
      data: formattedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        image: true,
        imageKitId: true,
        joinDate: true,

        address: true,
        emergencyContact: true,
        notes: true,
        mustChangePassword: true,
        lastLoginAt: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true } },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return {
      ...employee,
      image: this.storage.formatImageUrl(employee.image, employee.imageKitId),
    };
  }

  async update(id: string, updateDto: UpdateEmployeeDto) {
    const employee = await this.findOne(id);

    if (updateDto.email && updateDto.email !== employee.email) {
      const existing = await this.prisma.employee.findUnique({
        where: { email: updateDto.email },
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Email already in use');
      }
    }

    if (updateDto.designationId) {
      const designation = await this.prisma.designation.findUnique({
        where: { id: updateDto.designationId },
      });
      if (!designation) {
        throw new NotFoundException('Designation not found');
      }
    }

    if (updateDto.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: updateDto.departmentId },
      });
      if (!department) {
        throw new NotFoundException('Department not found');
      }
    }

    return this.prisma.employee.update({
      where: { id },
      data: {
        ...updateDto,
        joinDate: updateDto.joinDate ? new Date(updateDto.joinDate) : undefined,
      },
      omit: { password: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    const deleted = await this.prisma.employee.update({
      where: { id },
      data: { status: 'resigned' },
    });

    return { message: 'Employee moved to resigned status', id: deleted.id };
  }

  async uploadImage(id: string, file: Buffer, fileName: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (employee.imageKitId) {
      try {
        await this.storage.deleteFile(employee.imageKitId);
      } catch (error) {
        this.logger.warn(
          `Failed to delete old image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    const result = await this.storage.uploadFile(file, fileName, {
      folder: 'employees',
    });

    return this.prisma.employee.update({
      where: { id },
      data: {
        image: result.url,
        imageKitId: result.path,
      },
      omit: { password: true },
    });
  }

  async deleteImage(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (employee.imageKitId) {
      try {
        await this.storage.deleteFile(employee.imageKitId);
      } catch (error) {
        this.logger.warn(
          `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        );
      }
    }

    return this.prisma.employee.update({
      where: { id },
      data: { image: null, imageKitId: null },
      omit: { password: true },
    });
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const isValid = await bcrypt.compare(currentPassword, employee.password);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    return this.prisma.employee.update({
      where: { id },
      data: {
        password: hashedPassword,
        mustChangePassword: false,
      },
      omit: { password: true },
    });
  }

  async resetPassword(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    const updated = await this.prisma.employee.update({
      where: { id },
      data: {
        password: hashedPassword,
        mustChangePassword: true,
      },
      omit: { password: true },
    });

    // ✅ SEND PASSWORD RESET EMAIL TO EMPLOYEE (via queue)
    await this.emailQueue.add(
      'employee-welcome',
      {
        data: {
          email: employee.email,
          name: employee.name,
          password: temporaryPassword,
          loginUrl: `${process.env.ADMIN_URL || 'http://localhost:3001'}/login`,
          department: employee.departmentId || undefined,
          designation: employee.designationId || undefined,
        },
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    );

    return updated;
  }
}
