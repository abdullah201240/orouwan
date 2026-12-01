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
  Request,
  BadRequestException,
  UnauthorizedException,
  HttpCode,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiHeader,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { FastifyRequest } from 'fastify';
import { CartService } from './cart.service';
import { RedisService } from '../redis/redis.service';
import { AddToCartDto, UpdateCartDto } from './dto/cart.dto';
import { Public } from '../../common/decorators/public.decorator';
import { auth } from '../../lib/auth';

@ApiTags('cart')
@Controller('cart')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly redis: RedisService,
  ) {}

  private async getVerifiedUserId(
    req: FastifyRequest,
  ): Promise<string | undefined> {
    try {
      const session = await auth.api.getSession({
        headers: req.headers as Record<string, string>,
      });
      return session?.user?.id || undefined;
    } catch {
      return undefined;
    }
  }

  private async resolveCartIdentity(
    req: FastifyRequest,
    headerSessionId?: string,
  ): Promise<{ sessionId: string; userId?: string }> {
    const verifiedUserId = await this.getVerifiedUserId(req);
    if (verifiedUserId) {
      return { sessionId: verifiedUserId, userId: verifiedUserId };
    }

    if (!headerSessionId) {
      throw new BadRequestException('Session ID is required');
    }

    if (!headerSessionId.startsWith('session-')) {
      throw new UnauthorizedException(
        'Valid authentication or guest session ID is required',
      );
    }

    return { sessionId: headerSessionId, userId: undefined };
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get cart items' })
  @ApiResponse({ status: 200, description: 'Cart retrieved' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest cart',
  })
  async getCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId?: string,
    @Query('couponCode') couponCode?: string,
    @Query('email') email?: string,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    return this.cartService.getCart(
      identity.sessionId,
      couponCode,
      email,
      identity.userId,
    );
  }

  @Post()
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Add items to cart' })
  @ApiResponse({ status: 201, description: 'Items added to cart' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest cart',
  })
  async addToCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId: string | undefined,
    @Body() dto: AddToCartDto,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    return this.cartService.addToCart(identity.sessionId, dto);
  }

  @Patch()
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Update cart items (quantity)' })
  @ApiResponse({ status: 200, description: 'Cart updated' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest cart',
  })
  async updateCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId: string | undefined,
    @Body() dto: UpdateCartDto,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    return this.cartService.updateCart(identity.sessionId, dto);
  }

  @Delete('item/:itemId')
  @Public()
  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiResponse({ status: 200, description: 'Item removed from cart' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest cart',
  })
  async removeFromCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId: string | undefined,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    return this.cartService.removeFromCart(identity.sessionId, itemId);
  }

  @Delete()
  @Public()
  @ApiOperation({ summary: 'Clear cart' })
  @ApiResponse({ status: 200, description: 'Cart cleared' })
  @ApiHeader({
    name: 'x-session-id',
    required: false,
    description: 'Session ID for guest cart',
  })
  async clearCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId?: string,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    return this.cartService.clearCart(identity.sessionId);
  }

  // ==================== GUEST CHECKOUT EMAIL ====================

  @Post('guest-email')
  @Public()
  @HttpCode(200)
  @ApiOperation({ summary: 'Save guest email for abandoned cart recovery' })
  @ApiResponse({ status: 200, description: 'Email saved successfully' })
  async saveGuestEmail(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId: string | undefined,
    @Body() body: { email: string; name?: string },
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }

    // Store in Redis with 7-day TTL
    const emailKey = `checkout-email:${identity.sessionId}`;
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
    @Request() req: FastifyRequest,
    @Headers('x-session-id') sessionId: string | undefined,
    @Body() body: any,
  ) {
    const identity = await this.resolveCartIdentity(req, sessionId);

    const sessionKey = `checkout-session:${identity.sessionId}`;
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
    required: false,
    description: 'Deprecated: user identity is resolved from verified session',
  })
  async mergeCart(
    @Request() req: FastifyRequest,
    @Headers('x-session-id') _sessionId: string | undefined,
    @Body() body: { guestSessionId: string },
  ) {
    const verifiedUserId = await this.getVerifiedUserId(req);
    if (!verifiedUserId) {
      throw new UnauthorizedException(
        'Authentication is required to merge cart',
      );
    }
    if (!body?.guestSessionId || !body.guestSessionId.startsWith('session-')) {
      throw new BadRequestException('Valid guest session ID is required');
    }
    return this.cartService.mergeCart(body.guestSessionId, verifiedUserId);
  }
}
