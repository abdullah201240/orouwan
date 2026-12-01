import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  NotFoundException,
  Request,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CustomersService, CustomerListQuery } from './customers.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BetterAuthGuard } from '../../common/guards/better-auth.guard';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  // ==================== ADMIN ROUTES (Employee JWT Auth) ====================

  /**
   * GET /customers/admin/stats
   * Aggregate KPI stats for the admin dashboard
   */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard)
  async getCustomerStats() {
    return this.customersService.getCustomerStats();
  }

  /**
   * GET /customers/admin
   * Paginated list of all customers with order metrics
   */
  @Get('admin')
  @UseGuards(JwtAuthGuard)
  async getCustomers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('verified') verified?: string,
  ) {
    const query: CustomerListQuery = {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
      sortBy,
      sortOrder,
      verified,
    };
    return this.customersService.getCustomers(query);
  }

  /**
   * GET /customers/admin/carts
   * Retrieve all active carts in the system
   */
  @Get('admin/carts')
  @UseGuards(JwtAuthGuard)
  async getActiveCarts() {
    return this.customersService.getActiveCarts();
  }

  /**
   * GET /customers/admin/checkouts
   * Retrieve all active checkout sessions in the system
   */
  @Get('admin/checkouts')
  @UseGuards(JwtAuthGuard)
  async getActiveCheckouts() {
    return this.customersService.getActiveCheckouts();
  }

  /**
   * GET /customers/admin/:id
   * Full customer profile with order history
   */
  @Get('admin/:id')
  @UseGuards(JwtAuthGuard)
  async getCustomerById(@Param('id') id: string) {
    const customer = await this.customersService.getCustomerById(id);
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    return customer;
  }

  // ==================== CUSTOMER SELF-SERVICE ROUTES (Better Auth) ====================

  /**
   * GET /customers/me/addresses
   * Get all saved addresses for the authenticated customer
   */
  @Get('me/addresses')
  @UseGuards(BetterAuthGuard)
  @ApiOperation({ summary: 'Get saved addresses for current user' })
  @ApiResponse({ status: 200, description: 'List of addresses' })
  async getMyAddresses(@Request() req: Request & { user: { id: string } }) {
    return this.customersService.getAddresses(req.user.id);
  }

  /**
   * POST /customers/me/addresses
   * Create a new address for the authenticated customer
   */
  @Post('me/addresses')
  @UseGuards(BetterAuthGuard)
  @ApiOperation({ summary: 'Create a new saved address' })
  @ApiResponse({ status: 201, description: 'Address created' })
  async createAddress(
    @Request() req: Request & { user: { id: string } },
    @Body() dto: CreateAddressDto,
  ) {
    return this.customersService.createAddress(req.user.id, dto);
  }

  /**
   * PUT /customers/me/addresses/:id
   * Update an existing address
   */
  @Put('me/addresses/:id')
  @UseGuards(BetterAuthGuard)
  @ApiOperation({ summary: 'Update a saved address' })
  @ApiResponse({ status: 200, description: 'Address updated' })
  async updateAddress(
    @Request() req: Request & { user: { id: string } },
    @Param('id') addressId: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.customersService.updateAddress(req.user.id, addressId, dto);
  }

  /**
   * PATCH /customers/me/addresses/:id/default
   * Set an address as the default shipping address
   */
  @Patch('me/addresses/:id/default')
  @UseGuards(BetterAuthGuard)
  @ApiOperation({ summary: 'Set address as default' })
  @ApiResponse({ status: 200, description: 'Default address updated' })
  async setDefaultAddress(
    @Request() req: Request & { user: { id: string } },
    @Param('id') addressId: string,
  ) {
    return this.customersService.setDefaultAddress(req.user.id, addressId);
  }

  /**
   * DELETE /customers/me/addresses/:id
   * Delete a saved address
   */
  @Delete('me/addresses/:id')
  @UseGuards(BetterAuthGuard)
  @ApiOperation({ summary: 'Delete a saved address' })
  @ApiResponse({ status: 200, description: 'Address deleted' })
  async deleteAddress(
    @Request() req: Request & { user: { id: string } },
    @Param('id') addressId: string,
  ) {
    return this.customersService.deleteAddress(req.user.id, addressId);
  }

  /**
   * DELETE /customers/me/account
   * Permanently delete the authenticated customer's account
   */
  @Delete('me/account')
  @UseGuards(BetterAuthGuard)
  @HttpCode(200)
  @ApiOperation({ summary: 'Delete customer account permanently' })
  @ApiResponse({ status: 200, description: 'Account deleted' })
  async deleteMyAccount(@Request() req: Request & { user: { id: string } }) {
    return this.customersService.deleteAccount(req.user.id);
  }
}
