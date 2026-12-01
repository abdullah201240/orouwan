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
  ParseIntPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { ContactMessagesService } from './contact-messages.service';
import type { ContactMessage } from './contact-messages.service';
import {
  CreateContactMessageDto,
  UpdateContactMessageDto,
  ContactMessageQueryDto,
} from './dto/contact-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Contact Messages')
@Controller('contact-messages')
@Throttle({ default: { limit: 20, ttl: 60000 } })
export class ContactMessagesController {
  constructor(
    private readonly contactMessagesService: ContactMessagesService,
  ) {}

  @Post()
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a new contact message' })
  @ApiResponse({ status: 201, description: 'Message submitted successfully' })
  async create(
    @Body() createDto: CreateContactMessageDto,
  ): Promise<ContactMessage> {
    return this.contactMessagesService.create(createDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all contact messages with pagination and filters',
  })
  @ApiResponse({
    status: 200,
    description: 'Return paginated contact messages',
  })
  async findAll(@Query() query: ContactMessageQueryDto): Promise<{
    data: ContactMessage[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.contactMessagesService.findAll(query);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get contact message statistics' })
  @ApiResponse({ status: 200, description: 'Return contact message stats' })
  async getStats(): Promise<{
    total: number;
    unread: number;
    read: number;
    replied: number;
    archived: number;
  }> {
    return this.contactMessagesService.getStats();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single contact message by ID' })
  @ApiResponse({ status: 200, description: 'Return the contact message' })
  @ApiResponse({ status: 404, description: 'Contact message not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ContactMessage> {
    return this.contactMessagesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a contact message status' })
  @ApiResponse({ status: 200, description: 'Message updated successfully' })
  @ApiResponse({ status: 404, description: 'Contact message not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateContactMessageDto,
  ): Promise<ContactMessage> {
    return this.contactMessagesService.update(id, updateDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a contact message' })
  @ApiResponse({ status: 204, description: 'Message deleted successfully' })
  @ApiResponse({ status: 404, description: 'Contact message not found' })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.contactMessagesService.remove(id);
  }
}
