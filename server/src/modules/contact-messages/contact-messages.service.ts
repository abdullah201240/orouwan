import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import {
  CreateContactMessageDto,
  UpdateContactMessageDto,
  ContactMessageQueryDto,
} from './dto/contact-message.dto';
import { ContactStatus } from '../../../generated/prisma/enums';
import { NotificationsService } from '../notifications/notifications.service';

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class ContactMessagesService {
  constructor(
    private prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(createDto: CreateContactMessageDto): Promise<ContactMessage> {
    const message = await this.prisma.contactMessage.create({
      data: createDto,
    });

    await this.notifications
      .create({
        title: 'New Contact Message',
        message: `From ${message.name} (${message.email}): "${message.subject}"`,
        type: 'contact_message',
        link: '/contact-messages',
      })
      .catch(() => {});

    return message;
  }

  async findAll(query: ContactMessageQueryDto): Promise<{
    data: ContactMessage[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const {
      status,
      email,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    // Status filter
    if (status) {
      where.status = status;
    }

    // Email filter
    if (email) {
      where.email = {
        contains: email,
        mode: 'insensitive',
      };
    }

    // Search across multiple fields
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { subject: { contains: search, mode: 'insensitive' } },
        { message: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.contactMessage.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number): Promise<ContactMessage> {
    const message = await this.prisma.contactMessage.findUnique({
      where: { id },
    });

    if (!message) {
      throw new NotFoundException(`Contact message with ID ${id} not found`);
    }

    return message;
  }

  async update(
    id: number,
    updateDto: UpdateContactMessageDto,
  ): Promise<ContactMessage> {
    const message = await this.prisma.contactMessage.findUnique({
      where: { id },
    });

    if (!message) {
      throw new NotFoundException(`Contact message with ID ${id} not found`);
    }

    return this.prisma.contactMessage.update({
      where: { id },
      data: updateDto,
    });
  }

  async remove(id: number): Promise<void> {
    const message = await this.prisma.contactMessage.findUnique({
      where: { id },
    });

    if (!message) {
      throw new NotFoundException(`Contact message with ID ${id} not found`);
    }

    await this.prisma.contactMessage.delete({
      where: { id },
    });
  }

  async getStats(): Promise<{
    total: number;
    unread: number;
    read: number;
    replied: number;
    archived: number;
  }> {
    const [total, unread, read, replied, archived] = await Promise.all([
      this.prisma.contactMessage.count(),
      this.prisma.contactMessage.count({ where: { status: 'unread' } }),
      this.prisma.contactMessage.count({ where: { status: 'read' } }),
      this.prisma.contactMessage.count({ where: { status: 'replied' } }),
      this.prisma.contactMessage.count({ where: { status: 'archived' } }),
    ]);

    return { total, unread, read, replied, archived };
  }
}
