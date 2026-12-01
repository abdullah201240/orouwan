import { Test, TestingModule } from '@nestjs/testing';
import { CostingsService } from './costings.service';
import { PrismaService } from '../../config/prisma.service';

describe('CostingsService', () => {
  let service: CostingsService;

  const mockPrisma = {
    order: {
      aggregate: jest.fn(),
    },
    orderCosting: {
      aggregate: jest.fn(),
    },
    costing: {
      aggregate: jest.fn(),
    },
    investment: {
      aggregate: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CostingsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<CostingsService>(CostingsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('getAccountsOverview', () => {
    it('should exclude cancelled orders when aggregating receivables and received amounts', async () => {
      mockPrisma.order.aggregate.mockResolvedValue({
        _sum: { total: 10000, receivedAmount: 7500 },
      });
      mockPrisma.orderCosting.aggregate.mockResolvedValue({
        _sum: {
          productCost: 3000,
          marketingCost: 500,
          actualShippingCost: 200,
          otherCosts: 100,
        },
      });
      mockPrisma.costing.aggregate.mockResolvedValue({
        _sum: { amount: 1200 },
      });
      mockPrisma.investment.aggregate.mockResolvedValue({
        _sum: { amount: 20000 },
      });

      const result = await service.getAccountsOverview();

      expect(mockPrisma.order.aggregate).toHaveBeenCalledWith({
        where: { status: { not: 'cancelled' } },
        _sum: {
          total: true,
          receivedAmount: true,
        },
      });
      expect(result.financials.totalReceivables).toBe(10000);
      expect(result.financials.totalReceived).toBe(7500);
      expect(result.financials.totalDues).toBe(2500);
    });
  });
});
