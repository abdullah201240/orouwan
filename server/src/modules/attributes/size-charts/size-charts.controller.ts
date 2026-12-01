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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { SizeChartsService } from './size-charts.service';
import {
  CreateSizeChartDto,
  UpdateSizeChartDto,
  SizeChartQueryDto,
} from './dto/size-chart.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

@ApiTags('size-charts')
@ApiBearerAuth()
@Controller('size-charts')
@UseGuards(JwtAuthGuard)
export class SizeChartsController {
  constructor(private readonly sizeChartsService: SizeChartsService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new size chart' })
  @ApiResponse({ status: 201, description: 'Size chart created' })
  @ApiResponse({
    status: 409,
    description: 'Size chart with slug already exists',
  })
  create(@Body() createDto: CreateSizeChartDto) {
    return this.sizeChartsService.create(createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all size charts' })
  @ApiResponse({ status: 200, description: 'List of size charts' })
  findAll(@Query() query: SizeChartQueryDto) {
    return this.sizeChartsService.findAll(query);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get size chart by ID' })
  @ApiResponse({ status: 200, description: 'Size chart found' })
  @ApiResponse({ status: 404, description: 'Size chart not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.sizeChartsService.findOne(id);
  }

  @Put(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update size chart' })
  @ApiResponse({ status: 200, description: 'Size chart updated' })
  @ApiResponse({ status: 404, description: 'Size chart not found' })
  @ApiResponse({
    status: 409,
    description: 'Size chart with slug already exists',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateSizeChartDto,
  ) {
    return this.sizeChartsService.update(id, updateDto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete size chart (soft delete)' })
  @ApiResponse({ status: 204, description: 'Size chart deleted' })
  @ApiResponse({ status: 404, description: 'Size chart not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.sizeChartsService.remove(id);
  }
}
