import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CreateCostingDto, UpdateCostingDto } from './dto/create-costing.dto';

@Injectable()
export class CostingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCostingDto) {
    const costing = await this.prisma.costing.create({
      data: {
        name: dto.name,
        amount: dto.amount,
        date: new Date(dto.date),
        notes: dto.notes,
      },
    });

    return this.mapCosting(costing);
  }

  async findAll(search?: string, fromDate?: string, toDate?: string) {
    const where: any = {};

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (fromDate || toDate) {
      where.date = {};
      if (fromDate) {
        where.date.gte = new Date(fromDate);
      }
      if (toDate) {
        where.date.lte = new Date(toDate);
      }
    }

    const costings = await this.prisma.costing.findMany({
      where,
      orderBy: {
        date: 'desc',
      },
    });

    // Compute total sum of costings
    const totalAmount = costings.reduce((sum, item) => sum + Number(item.amount), 0);

    return {
      costings: costings.map((item) => this.mapCosting(item)),
      totalAmount,
      count: costings.length,
    };
  }

  async findOne(id: number) {
    const costing = await this.prisma.costing.findUnique({
      where: { id },
    });

    if (!costing) {
      throw new NotFoundException('Costing record not found');
    }

    return this.mapCosting(costing);
  }

  async update(id: number, dto: UpdateCostingDto) {
    const exists = await this.prisma.costing.findUnique({
      where: { id },
    });

    if (!exists) {
      throw new NotFoundException('Costing record not found');
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.amount !== undefined) data.amount = dto.amount;
    if (dto.date !== undefined) data.date = new Date(dto.date);
    if (dto.notes !== undefined) data.notes = dto.notes;

    const updated = await this.prisma.costing.update({
      where: { id },
      data,
    });

    return this.mapCosting(updated);
  }

  async remove(id: number) {
    const exists = await this.prisma.costing.findUnique({
      where: { id },
    });

    if (!exists) {
      throw new NotFoundException('Costing record not found');
    }

    await this.prisma.costing.delete({
      where: { id },
    });

    return { success: true };
  }

  async getAccountsOverview() {
    const [ordersAgg, orderCostingAgg, generalCostingAgg, investmentAgg] = await Promise.all([
      this.prisma.order.aggregate({
        where: {
          status: { not: 'cancelled' },
        },
        _sum: {
          total: true,
          receivedAmount: true,
        },
      }),
      this.prisma.orderCosting.aggregate({
        _sum: {
          productCost: true,
          marketingCost: true,
          actualShippingCost: true,
          otherCosts: true,
        },
      }),
      this.prisma.costing.aggregate({
        _sum: {
          amount: true,
        },
      }),
      this.prisma.investment.aggregate({
        _sum: {
          amount: true,
        },
      }),
    ]);

    const totalReceivables = Number(ordersAgg._sum.total || 0);
    const totalReceived = Number(ordersAgg._sum.receivedAmount || 0);
    const totalDues = Math.max(0, totalReceivables - totalReceived);

    const orderProductCost = Number(orderCostingAgg._sum.productCost || 0);
    const orderMarketingCost = Number(orderCostingAgg._sum.marketingCost || 0);
    const orderShippingCost = Number(orderCostingAgg._sum.actualShippingCost || 0);
    const orderOtherCosts = Number(orderCostingAgg._sum.otherCosts || 0);
    const totalOrderCosting = orderProductCost + orderMarketingCost + orderShippingCost + orderOtherCosts;

    const totalGeneralCosting = Number(generalCostingAgg._sum.amount || 0);
    const totalCostings = totalOrderCosting + totalGeneralCosting;

    const totalInvestments = Number(investmentAgg._sum.amount || 0);

    const grossProfit = totalReceived - totalOrderCosting;
    const netProfit = totalReceived - totalCostings;

    return {
      financials: {
        totalReceivables,
        totalReceived,
        totalDues,
      },
      orderCosting: {
        productCost: orderProductCost,
        marketingCost: orderMarketingCost,
        shippingCost: orderShippingCost,
        otherCosts: orderOtherCosts,
        total: totalOrderCosting,
      },
      generalCosting: {
        total: totalGeneralCosting,
      },
      investments: {
        total: totalInvestments,
      },
      summary: {
        totalCostings,
        grossProfit,
        netProfit,
        balance: totalInvestments + totalReceived - totalCostings,
      }
    };
  }

  private mapCosting(item: any) {
    return {
      id: item.id,
      name: item.name,
      amount: Number(item.amount),
      date: item.date,
      notes: item.notes,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
}
