import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { PopupService } from './popup.service';
import type { Popup } from './popup.service';
import { CreatePopupDto, UpdatePopupDto, PopupQueryDto } from './dto/popup.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Popup')
@Controller('popup')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class PopupController {
  constructor(private readonly popupService: PopupService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new popup' })
  @ApiResponse({ status: 201, description: 'Popup created successfully' })
  async create(@Body() createPopupDto: CreatePopupDto): Promise<Popup> {
    return this.popupService.create(createPopupDto);
  }

  @Post('upload-image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a popup image to ImageKit' })
  @ApiResponse({ status: 201, description: 'Image uploaded successfully' })
  async uploadImage(
    @Req() request: FastifyRequest,
  ): Promise<{ url: string; path: string }> {
    try {
      const file = await request.file();

      if (!file) {
        throw new Error('No file provided');
      }

      const buffer = await file.toBuffer();
      const result = await this.popupService.uploadImage(buffer, file.filename);

      return {
        url: result.url,
        path: result.path,
      };
    } catch (error) {
      throw new Error(
        `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all popups with pagination and filters' })
  @ApiResponse({ status: 200, description: 'Return paginated popups' })
  async findAll(@Query() query: PopupQueryDto): Promise<{
    data: Popup[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.popupService.findAll(query);
  }

  @Get('active')
  @Public()
  @ApiOperation({ summary: 'Get active popup for website display' })
  @ApiResponse({ status: 200, description: 'Return active popup' })
  async getActivePopup(): Promise<Popup | null> {
    return this.popupService.getActivePopup();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single popup by ID' })
  @ApiResponse({ status: 200, description: 'Return the popup' })
  @ApiResponse({ status: 404, description: 'Popup not found' })
  async findOne(@Param('id', ParseIntPipe) id: number): Promise<Popup> {
    return this.popupService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a popup' })
  @ApiResponse({ status: 200, description: 'Popup updated successfully' })
  @ApiResponse({ status: 404, description: 'Popup not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updatePopupDto: UpdatePopupDto,
  ): Promise<Popup> {
    return this.popupService.update(id, updatePopupDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a popup' })
  @ApiResponse({ status: 204, description: 'Popup deleted successfully' })
  @ApiResponse({ status: 404, description: 'Popup not found' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.popupService.remove(id);
  }
}
