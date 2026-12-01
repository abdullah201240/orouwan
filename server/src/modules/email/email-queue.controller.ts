import { Controller, Get, Post, Param } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('email-queue')
@Controller('email/queue')
export class EmailQueueController {
  constructor(@InjectQueue('email-queue') private emailQueue: Queue) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get email queue statistics' })
  async getQueueStats() {
    const [waiting, active, completed, failed] = await Promise.all([
      this.emailQueue.getWaitingCount(),
      this.emailQueue.getActiveCount(),
      this.emailQueue.getCompletedCount(),
      this.emailQueue.getFailedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
      successRate:
        completed > 0
          ? ((completed / (completed + failed)) * 100).toFixed(2) + '%'
          : 'N/A',
      totalProcessed: completed + failed,
    };
  }

  @Get('failed')
  @ApiOperation({ summary: 'Get failed email jobs' })
  async getFailedJobs() {
    const failed = await this.emailQueue.getFailed(0, 50);
    return failed.map((job) => ({
      id: job.id,
      name: job.name,
      data: job.data,
      failedReason: job.failedReason,
      finishedOn: job.finishedOn,
      attemptsMade: job.attemptsMade,
    }));
  }

  @Post('retry/:jobId')
  @ApiOperation({ summary: 'Retry a failed email job' })
  async retryFailedJob(@Param('jobId') jobId: string) {
    const job = await this.emailQueue.getJob(jobId);
    if (!job) {
      return { error: 'Job not found' };
    }
    await job.retry();
    return { message: 'Job retried successfully' };
  }
}
