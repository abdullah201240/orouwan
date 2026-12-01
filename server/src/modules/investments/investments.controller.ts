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
import { InvestmentsService } from './investments.service';
import { CreateInvestmentDto, UpdateInvestmentDto } from './dto/create-investment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('investments')
@Controller('investments')
@UseGuards(JwtAuthGuard)
export class InvestmentsController {
  constructor(private readonly investmentsService: InvestmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new investment record' })
  @ApiResponse({ status: 201, description: 'Investment created successfully' })
  async create(@Body() dto: CreateInvestmentDto) {
    return this.investmentsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all investment records with aggregates' })
  @ApiResponse({ status: 200, description: 'Investments retrieved successfully' })
  async findAll(
    @Query('search') search?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.investmentsService.findAll(search, fromDate, toDate);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single investment record' })
  @ApiResponse({ status: 200, description: 'Investment retrieved successfully' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.investmentsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an investment record' })
  @ApiResponse({ status: 200, description: 'Investment updated successfully' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvestmentDto,
  ) {
    return this.investmentsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an investment record' })
  @ApiResponse({ status: 200, description: 'Investment deleted successfully' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.investmentsService.remove(id);
  }
}
