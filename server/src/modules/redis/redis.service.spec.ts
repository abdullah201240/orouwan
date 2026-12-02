import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

describe('RedisService', () => {
  let service: RedisService;
  let mockClient: {
    scan: jest.Mock;
    del: jest.Mock;
    on: jest.Mock;
    quit: jest.Mock;
  };

  beforeEach(() => {
    const mockConfig = {
      get: jest.fn((key: string) => {
        if (key === 'env.redisHost') return 'localhost';
        if (key === 'env.redisPort') return 6379;
        return undefined;
      }),
    } as unknown as ConfigService;

    service = new RedisService(mockConfig);
    // Replace internal ioredis client with mock and close the lazy one cleanly
    mockClient = {
      scan: jest.fn(),
      del: jest.fn(),
      on: jest.fn(),
      quit: jest.fn().mockResolvedValue('OK'),
    };
    (service as unknown as { client: typeof mockClient }).client = mockClient;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('delByPattern', () => {
    it('returns 0 and skips del when no keys match', async () => {
      mockClient.scan.mockResolvedValue(['0', []]);

      const deleted = await service.delByPattern('products:*');

      expect(deleted).toBe(0);
      expect(mockClient.del).not.toHaveBeenCalled();
    });

    it('batches client.del calls in chunks of 500 for >500 keys', async () => {
      const keys = Array.from({ length: 1250 }, (_, i) => `products:key:${i}`);
      mockClient.scan.mockResolvedValue(['0', keys]);
      mockClient.del.mockImplementation((...chunk: string[]) =>
        Promise.resolve(chunk.length),
      );

      const deleted = await service.delByPattern('products:*');

      expect(deleted).toBe(1250);
      expect(mockClient.del).toHaveBeenCalledTimes(3);
      expect(mockClient.del.mock.calls[0]).toHaveLength(500);
      expect(mockClient.del.mock.calls[1]).toHaveLength(500);
      expect(mockClient.del.mock.calls[2]).toHaveLength(250);
      expect(mockClient.del.mock.calls[0][0]).toBe('products:key:0');
      expect(mockClient.del.mock.calls[2][249]).toBe('products:key:1249');
    });
  });
});
