import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let healthService: { [key: string]: jest.Mock };
  const originalEnv = process.env;

  beforeEach(async () => {
    healthService = {
      check: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: healthService }],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
    process.env = originalEnv;
  });

  describe('check', () => {
    it('composes health data with uptime and env vars', async () => {
      healthService.check.mockResolvedValue({
        status: 'healthy',
        checks: {
          database: { status: 'up', responseTime: '5ms' },
          redis: { status: 'up', responseTime: '2ms' },
          memory: {
            status: 'ok',
            usedMB: 100,
            totalMB: 512,
            percentage: 19.5,
          },
        },
      });

      const req = { id: 'req-123' } as any;
      const result = await controller.check(req);

      expect(result.status).toBe('healthy');
      expect(result.timestamp).toBeDefined();
      expect(result.uptime).toBeGreaterThan(0);
      expect(result.requestId).toBe('req-123');
      expect(result.checks.database).toEqual({
        status: 'up',
        responseTime: '5ms',
      });
      expect(result.checks.redis).toEqual({
        status: 'up',
        responseTime: '2ms',
      });
      expect(result.checks.memory).toEqual({
        status: 'ok',
        usedMB: 100,
        totalMB: 512,
        percentage: 19.5,
      });
    });

    it('uses N/A when no request ID', async () => {
      healthService.check.mockResolvedValue({
        status: 'healthy',
        checks: {
          database: { status: 'up', responseTime: '5ms' },
          redis: { status: 'up', responseTime: '2ms' },
          memory: { status: 'ok', usedMB: 100, totalMB: 512, percentage: 19 },
        },
      });

      const req = {} as any;
      const result = await controller.check(req);

      expect(result.requestId).toBe('N/A');
    });

    it('uses env version and environment', async () => {
      process.env.npm_package_version = '2.5.0';
      process.env.NODE_ENV = 'production';

      healthService.check.mockResolvedValue({
        status: 'healthy',
        checks: {
          database: { status: 'up', responseTime: '5ms' },
          redis: { status: 'up', responseTime: '2ms' },
          memory: { status: 'ok', usedMB: 100, totalMB: 512, percentage: 19 },
        },
      });

      const result = await controller.check({});

      expect(result.version).toBe('2.5.0');
      expect(result.environment).toBe('production');
    });

    it('defaults version to 1.0.0 and environment to development', async () => {
      delete process.env.npm_package_version;
      delete process.env.NODE_ENV;

      healthService.check.mockResolvedValue({
        status: 'healthy',
        checks: {
          database: { status: 'up', responseTime: '5ms' },
          redis: { status: 'up', responseTime: '2ms' },
          memory: { status: 'ok', usedMB: 100, totalMB: 512, percentage: 19 },
        },
      });

      const result = await controller.check({});

      expect(result.version).toBe('1.0.0');
      expect(result.environment).toBe('development');
    });
  });
});
