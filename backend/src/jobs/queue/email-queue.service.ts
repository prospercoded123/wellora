import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { randomUUID } from 'node:crypto';
import type { EmailMessage } from '../../notifications/email/email-provider.interface';
import { EMAIL_QUEUE_NAME } from './email-queue.constants';

@Injectable()
export class EmailQueueService implements OnModuleDestroy {
  private connection?: IORedis;
  private queue?: Queue<EmailMessage>;

  async enqueue(message: EmailMessage): Promise<string> {
    const job = await this.getQueue().add('send-email', message, {
      jobId: randomUUID(),
    });
    if (!job.id) {
      throw new Error('Email job was queued without an id');
    }
    return job.id;
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
    if (this.connection) {
      await this.connection.quit();
    }
  }

  private getQueue(): Queue<EmailMessage> {
    if (this.queue) {
      return this.queue;
    }

    const redisUrl = process.env.REDIS_URL?.trim();
    if (!redisUrl) {
      throw new Error('REDIS_URL is required to queue email');
    }

    this.connection = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
    });
    this.queue = new Queue<EmailMessage>(EMAIL_QUEUE_NAME, {
      connection: this.connection,
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: 'exponential', delay: 1_000 },
        removeOnComplete: 1_000,
        removeOnFail: false,
      },
    });
    return this.queue;
  }
}
