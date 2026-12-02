import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CreateInvestmentDto, UpdateInvestmentDto } from './dto/create-investment.dto';

@Injectable()
export class InvestmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInvestmentDto) {
    const investment = await this.prisma.investment.create({
      data: {
        name: dto.name,
        amount: dto.amount,
        date: new Date(dto.date),
        notes: dto.notes,
      },
    });

    return this.mapInvestment(investment);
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

    const investments = await this.prisma.investment.findMany({
      where,
      orderBy: {
        date: 'desc',
      },
    });

    // Compute total sum of investments
    const totalAmount = investments.reduce((sum, item) => sum + Number(item.amount), 0);

    return {
      investments: investments.map((item) => this.mapInvestment(item)),
      totalAmount,
      count: investments.length,
    };
  }

  async findOne(id: number) {
    const investment = await this.prisma.investment.findUnique({
      where: { id },
    });

    if (!investment) {
      throw new NotFoundException('Investment record not found');
    }

    return this.mapInvestment(investment);
  }

  async update(id: number, dto: UpdateInvestmentDto) {
    const exists = await this.prisma.investment.findUnique({
      where: { id },
    });

    if (!exists) {
      throw new NotFoundException('Investment record not found');
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.amount !== undefined) data.amount = dto.amount;
    if (dto.date !== undefined) data.date = new Date(dto.date);
    if (dto.notes !== undefined) data.notes = dto.notes;

    const updated = await this.prisma.investment.update({
      where: { id },
      data,
    });

    return this.mapInvestment(updated);
  }

  async remove(id: number) {
    const exists = await this.prisma.investment.findUnique({
      where: { id },
    });

    if (!exists) {
      throw new NotFoundException('Investment record not found');
    }

    await this.prisma.investment.delete({
      where: { id },
    });

    return { success: true };
  }

  private mapInvestment(item: any) {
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
