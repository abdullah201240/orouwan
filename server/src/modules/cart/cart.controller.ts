import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Headers,
  Query,
  UseGuards,
  BadRequestException,
  HttpCode,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CartService } from './cart.service';
import { RedisService } from '../redis/redis.service';
import { AddToCartDto, UpdateCartDto } from './dto/cart.dto';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('cart')
@Controller('cart')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly redis: RedisService,
  ) {}

  private getSessionId(headers: Record<string, string>): string {
    // Use existing session ID or generate a simple one based on IP
    const forwarded = headers['x-forwarded-for'];
    const ip = forwarded
      ? forwarded.split(',')[0]
      : headers['x-real-ip'] || 'unknown';
    return `session-${ip}-${Date.now()}`;
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get cart items' })
  @ApiResponse({ status: 200, description: 'Cart retrieved' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Session ID for guest cart',
  })
  getCart(
    @Headers('x-session-id') sessionId: string,
    @Query('couponCode') couponCode?: string,
    @Query('email') email?: string,
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }

    // If sessionId doesn't start with 'session-', it's likely a userId
    const userId = sessionId.startsWith('session-') ? undefined : sessionId;

    return this.cartService.getCart(sessionId, couponCode, email, userId);
  }

  @Post()
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Add items to cart' })
  @ApiResponse({ status: 201, description: 'Items added to cart' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Session ID for guest cart',
  })
  addToCart(
    @Headers('x-session-id') sessionId: string,
    @Body() dto: AddToCartDto,
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    return this.cartService.addToCart(sessionId, dto);
  }

  @Patch()
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update cart items (quantity)' })
  @ApiResponse({ status: 200, description: 'Cart updated' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Session ID for guest cart',
  })
  updateCart(
    @Headers('x-session-id') sessionId: string,
    @Body() dto: UpdateCartDto,
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    return this.cartService.updateCart(sessionId, dto);
  }

  @Delete('item/:itemId')
  @Public()
  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiResponse({ status: 200, description: 'Item removed from cart' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Session ID for guest cart',
  })
  removeFromCart(
    @Headers('x-session-id') sessionId: string,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    return this.cartService.removeFromCart(sessionId, itemId);
  }

  @Delete()
  @Public()
  @ApiOperation({ summary: 'Clear cart' })
  @ApiResponse({ status: 200, description: 'Cart cleared' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Session ID for guest cart',
  })
  clearCart(@Headers('x-session-id') sessionId: string) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    return this.cartService.clearCart(sessionId);
  }

  // ==================== GUEST CHECKOUT EMAIL ====================

  @Post('guest-email')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Save guest email for abandoned cart recovery' })
  @ApiResponse({ status: 200, description: 'Email saved successfully' })
  async saveGuestEmail(
    @Headers('x-session-id') sessionId: string,
    @Body() body: { email: string; name?: string },
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }

    // Store in Redis with 7-day TTL
    const emailKey = `checkout-email:${sessionId}`;
    await this.redis.set(
      emailKey,
      JSON.stringify({ email: body.email, name: body.name }),
      7 * 24 * 60 * 60, // 7 days
    );

    return { message: 'Email saved successfully' };
  }

  // ==================== CHECKOUT SESSION TRACKING ====================

  @Post('checkout-session')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Save real-time checkout session progress' })
  @ApiResponse({ status: 200, description: 'Checkout session saved' })
  async saveCheckoutSession(
    @Headers('x-session-id') sessionId: string,
    @Body() body: any,
  ) {
    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }

    const sessionKey = `checkout-session:${sessionId}`;
    const sessionData = {
      ...body,
      updatedAt: new Date().toISOString(),
    };

    await this.redis.set(
      sessionKey,
      JSON.stringify(sessionData),
      7 * 24 * 60 * 60, // 7 days TTL
    );

    return { success: true };
  }

  @Post('merge')
  @Public()
  @ApiOperation({ summary: 'Merge guest cart with user cart' })
  @ApiResponse({ status: 200, description: 'Carts merged successfully' })
  @ApiHeader({
    name: 'x-session-id',
    required: true,
    description: 'Current user session ID (userId)',
  })
  async mergeCart(
    @Headers('x-session-id') sessionId: string,
    @Body() body: { guestSessionId: string },
  ) {
    if (!sessionId) {
      throw new BadRequestException('User session ID is required');
    }
    if (!body.guestSessionId) {
      throw new BadRequestException('Guest session ID is required');
    }
    return this.cartService.mergeCart(body.guestSessionId, sessionId);
  }
}
