import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Headers,
  Request,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  UpdateOrderStatusDto,
  AssignDeliveryAgentDto,
} from './dto/update-order.dto';
import { EditOrderDto } from './dto/edit-order.dto';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FastifyRequest } from 'fastify';
import { auth } from '../../lib/auth';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Public()
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ status: 201, description: 'Order created successfully' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest orders',
  })
  async createOrder(
    @Body() dto: CreateOrderDto,
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId?: string,
  ) {
    // Try to get user session for linking the order by passing headers directly
    let userId: string | undefined;

    try {
      const session = await auth.api.getSession({
        headers: req.headers as Record<string, string>,
      });
      userId = session?.user?.id;
    } catch {
      // Silently fail and treat as guest if session is invalid
    }

    // Fallback: If session lookup failed but sessionId header contains a user ID (does not start with 'session-')
    if (!userId && sessionId && !sessionId.startsWith('session-')) {
      userId = sessionId;
    }

    return this.ordersService.createOrder(
      dto,
      sessionId,
      userId,
      req.ip,
      req.headers['user-agent'],
    );
  }

  @Get('track')
  @Public()
  @ApiOperation({ summary: 'Track an order' })
  @ApiResponse({ status: 200, description: 'Order retrieved for tracking' })
  async trackOrder(
    @Query('orderNumber') orderNumber: string,
    @Query('email') email?: string,
    @Query('phone') phone?: string,
  ) {
    return this.ordersService.trackOrder(orderNumber, email, phone);
  }

  @Get(':orderId')
  @Public()
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiResponse({ status: 200, description: 'Order retrieved' })
  @ApiHeader({ name: 'x-session-id', required: false })
  async getOrder(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId?: string,
  ) {
    // Try to resolve authenticated user for ownership validation
    let userId: string | undefined;
    try {
      const session = await auth.api.getSession({
        headers: req.headers as Record<string, string>,
      });
      userId = session?.user?.id;
    } catch {
      // Fall through to session-based guest validation
    }

    // Fallback: treat non-prefixed sessionId as userId
    if (!userId && sessionId && !sessionId.startsWith('session-')) {
      userId = sessionId;
    }

    return this.ordersService.getOrderById(orderId, userId, sessionId);
  }

  @Get('user')
  @ApiOperation({ summary: 'Get user orders' })
  @ApiResponse({ status: 200, description: 'User orders retrieved' })
  async getUserOrders(
    @Request() req: FastifyRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    try {
      // Get session from Better Auth by passing request headers directly
      const session = await auth.api.getSession({
        headers: req.headers as Record<string, string>,
      });

      if (!session?.user?.id) {
        return { orders: [], total: 0, page: 1, limit: 20, totalPages: 0 };
      }

      return this.ordersService.getUserOrders(
        session.user.id,
        page ? parseInt(page) : 1,
        limit ? parseInt(limit) : 20,
      );
    } catch {
      return { orders: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    }
  }

  @Get('guest/:sessionId')
  @Public()
  @ApiOperation({ summary: 'Get guest orders by session ID' })
  @ApiResponse({ status: 200, description: 'Guest orders retrieved' })
  async getGuestOrders(
    @Param('sessionId') sessionId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ordersService.getGuestOrders(
      sessionId,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
  }

  // Admin routes
  @Get('admin')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get all orders (Admin)' })
  @ApiResponse({ status: 200, description: 'All orders retrieved' })
  async getAllOrders(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('paymentMethod') paymentMethod?: string,
    @Query('excludeStatus') excludeStatus?: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.ordersService.getAllOrders({
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
      status,
      search,
      fromDate,
      toDate,
      paymentStatus,
      paymentMethod,
      excludeStatus,
      cursor,
    });
  }

  @Get('admin/stats')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get order statistics (Admin)' })
  @ApiResponse({ status: 200, description: 'Order statistics retrieved' })
  async getOrderStats() {
    return this.ordersService.getOrderStats();
  }

  @Patch('admin/:orderId/status')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update order status (Admin)' })
  @ApiResponse({ status: 200, description: 'Order status updated' })
  async updateOrderStatus(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    // adminId will be extracted from JWT token
    return this.ordersService.updateOrderStatus(orderId, dto);
  }

  @Patch('admin/:orderId/assign')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Assign delivery agent (Admin)' })
  @ApiResponse({ status: 200, description: 'Delivery agent assigned' })
  async assignDeliveryAgent(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() dto: AssignDeliveryAgentDto,
  ) {
    return this.ordersService.assignDeliveryAgent(orderId, dto.deliveryAgentId);
  }

  @Patch('admin/:orderId/edit')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary:
      'Edit order items, address, details, and recalculate values (Admin)',
  })
  @ApiResponse({ status: 200, description: 'Order updated successfully' })
  async editOrder(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() dto: EditOrderDto,
  ) {
    return this.ordersService.editOrder(orderId, dto);
  }
}
