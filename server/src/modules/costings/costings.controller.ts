import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { CostingsService } from './costings.service';
import { CreateCostingDto, UpdateCostingDto } from './dto/create-costing.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('costings')
@Controller('costings')
@UseGuards(JwtAuthGuard)
export class CostingsController {
  constructor(private readonly costingsService: CostingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new costing record' })
  @ApiResponse({ status: 201, description: 'Costing created successfully' })
  async create(@Body() dto: CreateCostingDto) {
    return this.costingsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all costing records with aggregates' })
  @ApiResponse({ status: 200, description: 'Costings retrieved successfully' })
  async findAll(
    @Query('search') search?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.costingsService.findAll(search, fromDate, toDate);
  }

  @Get('dashboard/overview')
  @ApiOperation({ summary: 'Get aggregated accounts and financial dashboard details' })
  @ApiResponse({ status: 200, description: 'Dashboard stats retrieved successfully' })
  async getAccountsOverview() {
    return this.costingsService.getAccountsOverview();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single costing record' })
  @ApiResponse({ status: 200, description: 'Costing retrieved successfully' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.costingsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a costing record' })
  @ApiResponse({ status: 200, description: 'Costing updated successfully' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCostingDto,
  ) {
    return this.costingsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a costing record' })
  @ApiResponse({ status: 200, description: 'Costing deleted successfully' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.costingsService.remove(id);
  }
}
