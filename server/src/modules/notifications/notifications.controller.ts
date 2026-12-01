import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Sse,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { QueryNotificationDto } from './dto/query-notification.dto';
import { Observable, map } from 'rxjs';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async findAll(@Query() query: QueryNotificationDto) {
    return this.service.findAll(query);
  }

  @UseGuards(JwtAuthGuard)
  @Post('mark-all-read')
  @HttpCode(HttpStatus.OK)
  async markAllAsRead() {
    return this.service.markAllAsRead();
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/read')
  async markAsRead(@Param('id') id: string) {
    return this.service.markAsRead(id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @UseGuards(JwtAuthGuard)
  @Sse('sse')
  sse(): Observable<any> {
    return this.service.sseStream$.pipe(
      map((notification) => ({
        data: notification,
      })),
    );
  }
}
