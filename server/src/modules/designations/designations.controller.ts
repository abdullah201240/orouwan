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
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DesignationsService } from './designations.service';
import {
  CreateDesignationDto,
  UpdateDesignationDto,
  DesignationQueryDto,
} from './dto/designation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('designations')
@ApiBearerAuth()
@Controller('designations')
@UseGuards(JwtAuthGuard)
export class DesignationsController {
  constructor(private readonly designationsService: DesignationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create new designation' })
  @ApiResponse({ status: 201, description: 'Designation created' })
  create(@Body() createDto: CreateDesignationDto) {
    return this.designationsService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all designations' })
  @ApiResponse({ status: 200, description: 'List of designations' })
  findAll(@Query() query: DesignationQueryDto) {
    return this.designationsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get designation by ID' })
  @ApiResponse({ status: 200, description: 'Designation found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.designationsService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update designation' })
  @ApiResponse({ status: 200, description: 'Designation updated' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateDesignationDto,
  ) {
    return this.designationsService.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete designation' })
  @ApiResponse({ status: 200, description: 'Designation deleted' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.designationsService.remove(id);
  }
}
