import { Controller, Get, Put, Body, UseGuards, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ShippingSettingsService } from './shipping-settings.service';
import { UpdateShippingSettingsDto } from './dto/update-shipping-settings.dto';
import { ShippingSettingsResponseDto } from './dto/shipping-settings-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Shipping Settings')
@Controller('shipping-settings')
export class ShippingSettingsController {
  constructor(
    private readonly shippingSettingsService: ShippingSettingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get shipping settings' })
  @ApiResponse({
    status: 200,
    description: 'Shipping settings retrieved successfully',
    type: ShippingSettingsResponseDto,
  })
  async getSettings(
    @Query('email') email?: string,
    @Query('userId') userId?: string,
  ): Promise<ShippingSettingsResponseDto> {
    return this.shippingSettingsService.getSettings(email, userId);
  }

  @Put()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update shipping settings (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Shipping settings updated successfully',
    type: ShippingSettingsResponseDto,
  })
  async updateSettings(
    @Body() dto: UpdateShippingSettingsDto,
  ): Promise<ShippingSettingsResponseDto> {
    return this.shippingSettingsService.updateSettings(dto);
  }
}
