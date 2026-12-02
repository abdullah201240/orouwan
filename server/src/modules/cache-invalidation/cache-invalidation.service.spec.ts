import { Test, TestingModule } from '@nestjs/testing';
import { CacheInvalidationService } from './cache-invalidation.service';
import { RedisService } from '../redis/redis.service';

describe('CacheInvalidationService', () => {
  let service: CacheInvalidationService;

  const mockRedis = {
    del: jest.fn().mockResolvedValue(1),
    delByPattern: jest.fn().mockResolvedValue(0),
  };

  beforeEach(async () => {
    delete process.env.REVALIDATION_SECRET;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CacheInvalidationService,
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<CacheInvalidationService>(CacheInvalidationService);
  });

  afterEach(() => jest.clearAllMocks());

  it('invalidateProductCache(categoryId) invalidates category, list, cursor, and bff patterns', async () => {
    await service.invalidateProductCache(7);

    expect(mockRedis.delByPattern).toHaveBeenCalledWith(
      'products:category:7:*',
    );
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:list:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:cursor:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:bff:*');
    expect(mockRedis.del).toHaveBeenCalledWith('products:search-index:v2');
    expect(mockRedis.del).toHaveBeenCalledWith('homepage:data');
  });

  it('invalidateDiscountCache invalidates discounts, cart, and product listing patterns', async () => {
    await service.invalidateDiscountCache();

    expect(mockRedis.delByPattern).toHaveBeenCalledWith('discounts:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('cart:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:list:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:cursor:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:bff:*');
    expect(mockRedis.del).toHaveBeenCalledWith('homepage:data');
  });

  it('invalidateStockCache invalidates stock:stats and product listing patterns', async () => {
    await service.invalidateStockCache();

    expect(mockRedis.del).toHaveBeenCalledWith('stock:stats');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:list:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:cursor:*');
    expect(mockRedis.delByPattern).toHaveBeenCalledWith('products:bff:*');
  });
});
