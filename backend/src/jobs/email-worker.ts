import * as Sentry from '@sentry/node';
import { Queue, UnrecoverableError, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { createServiceLogger } from '../observability/logging';
import { EMAIL_QUEUE_NAME } from './queue/email-queue.constants';
import { GmailSmtpAdapter } from '../notifications/email/gmail-smtp.adapter';
import type {
  EmailMessage,
  EmailProvider,
} from '../notifications/email/email-provider.interface';

const logger = createServiceLogger('wellora-email-worker');
const QUEUE_METRICS_INTERVAL_MS = 60_000;
export const JOB_DELAY_ALERT_MS = 10 * 60_000;
export const REDIS_MEMORY_ALERT_RATIO = 0.7;
const INCREMENT_DAILY_ATTEMPTS_SCRIPT = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
local limit = tonumber(ARGV[1])
if current >= limit then
  return -1
end
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
return count
`;

export function createEmailWorker(): {
  worker: Worker<EmailMessage>;
  connection: IORedis;
  close: () => Promise<void>;
} {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    throw new Error('REDIS_URL is required to start the email worker');
  }

  const dailyLimit = Number(process.env.SMTP_DAILY_ATTEMPT_LIMIT);
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1) {
    throw new Error('SMTP_DAILY_ATTEMPT_LIMIT must be a positive integer');
  }

  const configuredMemoryLimit = parseMemoryLimit(
    process.env.REDIS_MEMORY_LIMIT_BYTES,
  );
  const connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
  });
  const queue = new Queue<EmailMessage>(EMAIL_QUEUE_NAME, { connection });
  const emailProvider: EmailProvider = new GmailSmtpAdapter();
  const threshold = Math.ceil(dailyLimit * 0.8);

  const worker = new Worker<EmailMessage>(
    EMAIL_QUEUE_NAME,
    async (job) => {
      const currentTime = new Date();
      const secondsUntilUtcMidnight =
        86_400 -
        currentTime.getUTCHours() * 3_600 -
        currentTime.getUTCMinutes() * 60 -
        currentTime.getUTCSeconds();
      const key = `wellora:email:attempts:${currentTime
        .toISOString()
        .slice(0, 10)}`;
      const attempts = Number(
        await connection.eval(
          INCREMENT_DAILY_ATTEMPTS_SCRIPT,
          1,
          key,
          dailyLimit,
          secondsUntilUtcMidnight,
        ),
      );

      if (attempts === -1) {
        throw new UnrecoverableError('Configured daily SMTP limit reached');
      }
      if (attempts === threshold) {
        logger.warn(
          `Email attempts reached 80% of the configured daily limit (${dailyLimit})`,
        );
      }

      await emailProvider.send(job.data);
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, error) => {
    logger.error(
      {
        event: 'email_job_failed',
        jobId: job?.id ?? 'unknown',
        errorType: error.name,
      },
      'Email job failed',
    );
    Sentry.captureException(error);
  });
  worker.on('error', (error) => {
    logger.error({ errorType: error.name }, 'Email worker error');
    Sentry.captureException(error);
  });

  let sampling = false;
  let memoryAlertActive = false;
  let memoryLimitWarningLogged = false;
  let delayedJobAlertId: string | undefined;

  const sampleMetrics = async () => {
    if (sampling) {
      return;
    }
    sampling = true;

    try {
      const counts = await queue.getJobCounts(
        'waiting',
        'delayed',
        'active',
        'failed',
        'completed',
      );
      logger.info(
        { metric: 'email_queue_depth', ...counts },
        'Email queue depth sample',
      );

      const [oldestWaitingJob] = await queue.getWaiting(0, 0);
      if (oldestWaitingJob) {
        const waitMs = getEmailJobWaitMs(oldestWaitingJob.timestamp);
        if (
          hasEmailJobWaitExceeded(waitMs) &&
          delayedJobAlertId !== oldestWaitingJob.id
        ) {
          delayedJobAlertId = oldestWaitingJob.id;
          logger.warn(
            {
              alert: 'email_job_delay',
              jobId: oldestWaitingJob.id,
              waitMs,
              thresholdMs: JOB_DELAY_ALERT_MS,
            },
            'An email job has waited longer than 10 minutes',
          );
        }
      } else {
        delayedJobAlertId = undefined;
      }

      const memoryInfo = await connection.info('memory');
      const usedMemoryBytes = parseRedisInfoValue(memoryInfo, 'used_memory');
      const redisMemoryLimitBytes =
        configuredMemoryLimit ?? parseRedisInfoValue(memoryInfo, 'maxmemory');

      if (
        usedMemoryBytes !== undefined &&
        redisMemoryLimitBytes !== undefined &&
        redisMemoryLimitBytes > 0
      ) {
        const usageRatio = usedMemoryBytes / redisMemoryLimitBytes;
        logger.info(
          {
            metric: 'redis_memory_usage',
            usedMemoryBytes,
            maxMemoryBytes: redisMemoryLimitBytes,
            usageRatio,
          },
          'Redis memory sample',
        );

        if (
          isRedisMemoryThresholdExceeded(
            usedMemoryBytes,
            redisMemoryLimitBytes,
          ) &&
          !memoryAlertActive
        ) {
          memoryAlertActive = true;
          logger.warn(
            {
              alert: 'redis_memory_usage',
              usedMemoryBytes,
              maxMemoryBytes: redisMemoryLimitBytes,
              usageRatio,
              threshold: REDIS_MEMORY_ALERT_RATIO,
            },
            'Redis memory usage reached 70%',
          );
        } else if (usageRatio < REDIS_MEMORY_ALERT_RATIO) {
          memoryAlertActive = false;
        }
      } else if (!memoryLimitWarningLogged) {
        memoryLimitWarningLogged = true;
        logger.warn(
          { configuration: 'REDIS_MEMORY_LIMIT_BYTES' },
          'Redis memory limit is unavailable; memory alert is disabled',
        );
      }
    } catch (error) {
      logger.error(
        { errorType: error instanceof Error ? error.name : 'UnknownError' },
        'Email queue metrics sampling failed',
      );
      Sentry.captureException(error);
    } finally {
      sampling = false;
    }
  };

  const metricsTimer = setInterval(
    () => void sampleMetrics(),
    QUEUE_METRICS_INTERVAL_MS,
  );
  metricsTimer.unref();
  void sampleMetrics();

  return {
    worker,
    connection,
    async close() {
      clearInterval(metricsTimer);
      await worker.close();
      await queue.close();
      await connection.quit();
    },
  };
}

function parseMemoryLimit(value: string | undefined): number | undefined {
  if (!value?.trim()) {
    return undefined;
  }

  const limit = Number(value);
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new Error('REDIS_MEMORY_LIMIT_BYTES must be a positive integer');
  }
  return limit;
}

function parseRedisInfoValue(info: string, field: string): number | undefined {
  const match = info.match(new RegExp(`(?:^|\\r?\\n)${field}:(\\d+)`));
  if (!match?.[1]) {
    return undefined;
  }
  return Number(match[1]);
}

export function getEmailJobWaitMs(
  jobTimestamp: number,
  now = Date.now(),
): number {
  return Math.max(0, now - jobTimestamp);
}

export function hasEmailJobWaitExceeded(waitMs: number): boolean {
  return waitMs >= JOB_DELAY_ALERT_MS;
}

export function isRedisMemoryThresholdExceeded(
  usedMemoryBytes: number,
  maxMemoryBytes: number,
): boolean {
  return (
    maxMemoryBytes > 0 &&
    usedMemoryBytes / maxMemoryBytes >= REDIS_MEMORY_ALERT_RATIO
  );
}
