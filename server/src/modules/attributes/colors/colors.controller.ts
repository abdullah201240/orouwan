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
import { ColorsService } from './colors.service';
import { CreateColorDto, UpdateColorDto, ColorQueryDto } from './dto/color.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

@ApiTags('colors')
@ApiBearerAuth()
@Controller('colors')
@UseGuards(JwtAuthGuard)
export class ColorsController {
  constructor(private readonly colorsService: ColorsService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new color' })
  @ApiResponse({ status: 201, description: 'Color created' })
  @ApiResponse({ status: 409, description: 'Color with slug already exists' })
  create(@Body() createDto: CreateColorDto) {
    return this.colorsService.create(createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all colors' })
  @ApiResponse({ status: 200, description: 'List of colors' })
  findAll(@Query() query: ColorQueryDto) {
    return this.colorsService.findAll(query);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get color by ID' })
  @ApiResponse({ status: 200, description: 'Color found' })
  @ApiResponse({ status: 404, description: 'Color not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.colorsService.findOne(id);
  }

  @Put(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update color' })
  @ApiResponse({ status: 200, description: 'Color updated' })
  @ApiResponse({ status: 404, description: 'Color not found' })
  @ApiResponse({ status: 409, description: 'Color with slug already exists' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateColorDto,
  ) {
    return this.colorsService.update(id, updateDto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete color (soft delete)' })
  @ApiResponse({ status: 204, description: 'Color deleted' })
  @ApiResponse({ status: 404, description: 'Color not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.colorsService.remove(id);
  }
}
