import { Test, TestingModule } from '@nestjs/testing';
import { EmailQueueController } from './email-queue.controller';
import { EmailController } from './email.controller';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

describe('EmailQueueController', () => {
  let controller: EmailQueueController;
  let emailQueue: { [key: string]: jest.Mock };

  beforeEach(async () => {
    emailQueue = {
      getWaitingCount: jest.fn(),
      getActiveCount: jest.fn(),
      getCompletedCount: jest.fn(),
      getFailedCount: jest.fn(),
      getFailed: jest.fn(),
      getJob: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmailQueueController],
      providers: [
        {
          provide: 'BullQueue_email-queue',
          useValue: emailQueue,
        },
      ],
    }).compile();

    controller = module.get<EmailQueueController>(EmailQueueController);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── getQueueStats ────────────────────────────────────────────────────

  describe('getQueueStats', () => {
    it('returns stats with success rate', async () => {
      emailQueue.getWaitingCount.mockResolvedValue(2);
      emailQueue.getActiveCount.mockResolvedValue(1);
      emailQueue.getCompletedCount.mockResolvedValue(80);
      emailQueue.getFailedCount.mockResolvedValue(20);

      const result = await controller.getQueueStats();

      expect(result).toEqual({
        waiting: 2,
        active: 1,
        completed: 80,
        failed: 20,
        successRate: '80.00%',
        totalProcessed: 100,
      });
    });

    it('returns N/A when no completed jobs', async () => {
      emailQueue.getWaitingCount.mockResolvedValue(5);
      emailQueue.getActiveCount.mockResolvedValue(0);
      emailQueue.getCompletedCount.mockResolvedValue(0);
      emailQueue.getFailedCount.mockResolvedValue(0);

      const result = await controller.getQueueStats();

      expect(result.successRate).toBe('N/A');
      expect(result.totalProcessed).toBe(0);
    });

    it('calculates 100% when no failures', async () => {
      emailQueue.getWaitingCount.mockResolvedValue(0);
      emailQueue.getActiveCount.mockResolvedValue(0);
      emailQueue.getCompletedCount.mockResolvedValue(50);
      emailQueue.getFailedCount.mockResolvedValue(0);

      const result = await controller.getQueueStats();

      expect(result.successRate).toBe('100.00%');
    });
  });

  // ─── getFailedJobs ────────────────────────────────────────────────────

  describe('getFailedJobs', () => {
    it('maps failed jobs to custom shape', async () => {
      emailQueue.getFailed.mockResolvedValue([
        {
          id: '1',
          name: 'send-welcome',
          data: { email: 'user@test.com' },
          failedReason: 'SMTP error',
          finishedOn: 1700000000,
          attemptsMade: 3,
        },
      ]);

      const result = await controller.getFailedJobs();

      expect(result).toEqual([
        {
          id: '1',
          name: 'send-welcome',
          data: { email: 'user@test.com' },
          failedReason: 'SMTP error',
          finishedOn: 1700000000,
          attemptsMade: 3,
        },
      ]);
      expect(emailQueue.getFailed).toHaveBeenCalledWith(0, 50);
    });

    it('returns empty array when no failures', async () => {
      emailQueue.getFailed.mockResolvedValue([]);

      const result = await controller.getFailedJobs();

      expect(result).toEqual([]);
    });

    it('redacts sensitive resetLink and password fields without mutating source job data', async () => {
      const resetJobData = {
        data: {
          email: 'user@test.com',
          name: 'Test User',
          resetLink: 'https://orouwan.com/reset?token=super-secret-token',
          expiresInSeconds: 3600,
        },
      };
      const welcomeJobData = {
        email: 'emp@test.com',
        password: 'TempPassword123!',
        data: {
          email: 'emp@test.com',
          name: 'Employee',
          password: 'NestedPassword456!',
        },
      };

      emailQueue.getFailed.mockResolvedValue([
        {
          id: '10',
          name: 'password-reset',
          data: resetJobData,
          failedReason: 'SMTP timeout',
          finishedOn: 1700000001,
          attemptsMade: 3,
        },
        {
          id: '11',
          name: 'employee-welcome',
          data: welcomeJobData,
          failedReason: 'SMTP error',
          finishedOn: 1700000002,
          attemptsMade: 3,
        },
      ]);

      const result = await controller.getFailedJobs();

      expect(result[0].data).toEqual({
        data: {
          email: 'user@test.com',
          name: 'Test User',
          resetLink: '[REDACTED]',
          expiresInSeconds: 3600,
        },
      });
      expect(result[1].data).toEqual({
        email: 'emp@test.com',
        password: '[REDACTED]',
        data: {
          email: 'emp@test.com',
          name: 'Employee',
          password: '[REDACTED]',
        },
      });
      // Original job data must not be mutated
      expect(resetJobData.data.resetLink).toBe(
        'https://orouwan.com/reset?token=super-secret-token',
      );
      expect(welcomeJobData.password).toBe('TempPassword123!');
    });
  });

  // ─── auth guards ──────────────────────────────────────────────────────

  describe('auth guards', () => {
    it('protects EmailQueueController with class-level JwtAuthGuard', () => {
      const guards = Reflect.getMetadata('__guards__', EmailQueueController);
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
    });

    it('protects EmailController with class-level JwtAuthGuard', () => {
      const guards = Reflect.getMetadata('__guards__', EmailController);
      expect(guards).toBeDefined();
      expect(guards).toContain(JwtAuthGuard);
    });
  });

  // ─── retryFailedJob ───────────────────────────────────────────────────

  describe('retryFailedJob', () => {
    it('retries existing job', async () => {
      const mockJob = { retry: jest.fn().mockResolvedValue(undefined) };
      emailQueue.getJob.mockResolvedValue(mockJob);

      const result = await controller.retryFailedJob('1');

      expect(mockJob.retry).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Job retried successfully' });
    });

    it('returns error for non-existent job', async () => {
      emailQueue.getJob.mockResolvedValue(null);

      const result = await controller.retryFailedJob('999');

      expect(result).toEqual({ error: 'Job not found' });
    });
  });
});
