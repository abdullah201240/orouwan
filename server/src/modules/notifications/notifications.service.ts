import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { QueryNotificationDto } from './dto/query-notification.dto';
import { Subject } from 'rxjs';

@Injectable()
export class NotificationsService {
  private readonly sseSubject = new Subject<any>();

  constructor(private prisma: PrismaService) {}

  get sseStream$() {
    return this.sseSubject.asObservable();
  }

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        title: dto.title,
        message: dto.message,
        type: dto.type,
        link: dto.link || null,
      },
    });

    // Push to the live real-time stream
    this.sseSubject.next(notification);

    return notification;
  }

  async findAll(query: QueryNotificationDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { deletedAt: null };

    if (query.isRead !== undefined) {
      where.isRead = query.isRead === 'true';
    }

    const [data, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    const unreadCount = await this.prisma.notification.count({
      where: { isRead: false, deletedAt: null },
    });

    return {
      data,
      total,
      unreadCount,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async markAllAsRead() {
    return this.prisma.notification.updateMany({
      where: { isRead: false, deletedAt: null },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async remove(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }
}
