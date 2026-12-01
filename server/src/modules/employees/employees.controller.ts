import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeQueryDto,
  ChangePasswordDto,
} from './dto/employee.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface MulterFile {
  buffer: Buffer;
  originalname: string;
}

@ApiTags('employees')
@ApiBearerAuth()
@Controller('employees')
@UseGuards(JwtAuthGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @ApiOperation({ summary: 'Create new employee' })
  @ApiResponse({ status: 201, description: 'Employee created' })
  create(@Body() createDto: CreateEmployeeDto) {
    return this.employeesService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all employees' })
  @ApiResponse({ status: 200, description: 'List of employees' })
  findAll(@Query() query: EmployeeQueryDto) {
    return this.employeesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get employee by ID' })
  @ApiResponse({ status: 200, description: 'Employee found' })
  findOne(@Param('id') id: string) {
    return this.employeesService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update employee' })
  @ApiResponse({ status: 200, description: 'Employee updated' })
  update(@Param('id') id: string, @Body() updateDto: UpdateEmployeeDto) {
    return this.employeesService.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete employee (set as resigned)' })
  @ApiResponse({ status: 200, description: 'Employee removed' })
  remove(@Param('id') id: string) {
    return this.employeesService.remove(id);
  }

  @Post(':id/image')
  @ApiOperation({ summary: 'Upload employee image' })
  @ApiResponse({ status: 201, description: 'Image uploaded' })
  async uploadImage(@Param('id') id: string, @Request() req: FastifyRequest) {
    const data = await req.file();

    if (!data) {
      throw new BadRequestException('No file uploaded');
    }

    const buffer = await data.toBuffer();

    return this.employeesService.uploadImage(id, buffer, data.filename);
  }

  @Delete(':id/image')
  @ApiOperation({ summary: 'Delete employee image' })
  @ApiResponse({ status: 200, description: 'Image deleted' })
  deleteImage(@Param('id') id: string) {
    return this.employeesService.deleteImage(id);
  }

  @Post(':id/change-password')
  @ApiOperation({ summary: 'Change employee password' })
  @ApiResponse({ status: 200, description: 'Password changed' })
  changePassword(
    @Param('id') id: string,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.employeesService.changePassword(
      id,
      changePasswordDto.currentPassword,
      changePasswordDto.newPassword,
    );
  }

  @Post(':id/reset-password')
  @ApiOperation({ summary: 'Reset employee password to default' })
  @ApiResponse({ status: 200, description: 'Password reset' })
  resetPassword(@Param('id') id: string) {
    return this.employeesService.resetPassword(id);
  }
}
