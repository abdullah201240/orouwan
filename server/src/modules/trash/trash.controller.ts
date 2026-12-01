import {
  Controller,
  Get,
  Delete,
  Post,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TrashService } from './trash.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('trash')
@Controller('trash')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TrashController {
  constructor(private readonly trashService: TrashService) {}

  @Get()
  @ApiOperation({ summary: 'Get all soft-deleted items (trash)' })
  @ApiResponse({ status: 200, description: 'Trash items retrieved' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getTrash(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '50',
  ) {
    return this.trashService.getAllDeletedItems(
      parseInt(page),
      parseInt(limit),
    );
  }

  @Delete(':type/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Permanently delete an item from trash' })
  @ApiResponse({ status: 204, description: 'Item permanently deleted' })
  @ApiParam({
    name: 'type',
    description: 'Item type (Category, Product, etc.)',
  })
  @ApiParam({ name: 'id', description: 'Item ID' })
  async permanentDelete(@Param('type') type: string, @Param('id') id: string) {
    await this.trashService.permanentDelete(type, id);
  }

  @Post(':type/:id/restore')
  @ApiOperation({ summary: 'Restore a soft-deleted item' })
  @ApiResponse({ status: 200, description: 'Item restored successfully' })
  @ApiParam({
    name: 'type',
    description: 'Item type (Category, Product, etc.)',
  })
  @ApiParam({ name: 'id', description: 'Item ID' })
  async restoreItem(@Param('type') type: string, @Param('id') id: string) {
    return this.trashService.restoreItem(type, id);
  }

  @Delete('empty')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Empty entire trash (permanent delete all)' })
  @ApiResponse({ status: 204, description: 'Trash emptied successfully' })
  async emptyTrash() {
    return this.trashService.emptyTrash();
  }
}
