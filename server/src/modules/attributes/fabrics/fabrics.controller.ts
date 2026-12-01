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
import { FabricsService } from './fabrics.service';
import {
  CreateFabricDto,
  UpdateFabricDto,
  FabricQueryDto,
} from './dto/fabric.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

@ApiTags('fabrics')
@ApiBearerAuth()
@Controller('fabrics')
@UseGuards(JwtAuthGuard)
export class FabricsController {
  constructor(private readonly fabricsService: FabricsService) {}

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new fabric' })
  @ApiResponse({ status: 201, description: 'Fabric created' })
  @ApiResponse({ status: 409, description: 'Fabric with slug already exists' })
  create(@Body() createDto: CreateFabricDto) {
    return this.fabricsService.create(createDto);
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all fabrics' })
  @ApiResponse({ status: 200, description: 'List of fabrics' })
  findAll(@Query() query: FabricQueryDto) {
    return this.fabricsService.findAll(query);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get fabric by ID' })
  @ApiResponse({ status: 200, description: 'Fabric found' })
  @ApiResponse({ status: 404, description: 'Fabric not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.fabricsService.findOne(id);
  }

  @Put(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update fabric' })
  @ApiResponse({ status: 200, description: 'Fabric updated' })
  @ApiResponse({ status: 404, description: 'Fabric not found' })
  @ApiResponse({ status: 409, description: 'Fabric with slug already exists' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateFabricDto,
  ) {
    return this.fabricsService.update(id, updateDto);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete fabric (soft delete)' })
  @ApiResponse({ status: 204, description: 'Fabric deleted' })
  @ApiResponse({ status: 404, description: 'Fabric not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.fabricsService.remove(id);
  }
}
