import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsNotEmpty } from 'class-validator';
import { FirstOrderCouponService } from './first-order-coupon.service';
import { Public } from '../../common/decorators/public.decorator';

class SendCouponDto {
  @IsEmail()
  @IsNotEmpty()
  email!: string;
}

@ApiTags('first-order-coupon')
@Controller('first-order-coupon')
export class FirstOrderCouponController {
  constructor(
    private readonly firstOrderCouponService: FirstOrderCouponService,
  ) {}

  @Post('send')
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send first-order coupon to email' })
  @ApiResponse({ status: 200, description: 'Coupon sent successfully' })
  @ApiResponse({ status: 400, description: 'Not eligible or invalid email' })
  async sendCoupon(@Body() dto: SendCouponDto) {
    if (!dto.email || !this.isValidEmail(dto.email)) {
      throw new BadRequestException('Please provide a valid email address');
    }

    return this.firstOrderCouponService.sendFirstOrderCoupon(
      dto.email.toLowerCase().trim(),
    );
  }

  @Post('check-eligibility')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Check if email is eligible for first-order coupon',
  })
  @ApiResponse({ status: 200, description: 'Eligibility check result' })
  async checkEligibility(@Body() dto: SendCouponDto) {
    if (!dto.email || !this.isValidEmail(dto.email)) {
      throw new BadRequestException('Please provide a valid email address');
    }

    return this.firstOrderCouponService.checkEligibility(
      dto.email.toLowerCase().trim(),
    );
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
