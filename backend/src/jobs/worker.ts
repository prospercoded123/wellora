import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import * as Sentry from '@sentry/node';
import { createServiceLogger } from '../observability/logging';
import { initializeSentry } from '../observability/sentry';
import { createEmailWorker } from './email-worker';
import { WorkerModule } from './worker.module';

const logger = createServiceLogger('wellora-worker');

async function bootstrap(): Promise<void> {
  if (!initializeSentry('worker')) {
    logger.warn(
      { configuration: 'SENTRY_DSN' },
      'Sentry reporting is disabled',
    );
  }

  const applicationContext =
    await NestFactory.createApplicationContext(WorkerModule);
  const emailWorker = createEmailWorker();
  let shuttingDown = false;
  const shutdown = async (signal: NodeJS.Signals) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;

    logger.info({ signal }, 'Stopping email worker');
    try {
      await emailWorker.close();
      await applicationContext.close();
      await Sentry.flush(2_000);
    } catch (error) {
      logger.error(
        { errorType: error instanceof Error ? error.name : 'UnknownError' },
        'Email worker shutdown failed',
      );
      process.exitCode = 1;
    }
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap().catch((error: unknown) => {
  logger.error(
    { errorType: error instanceof Error ? error.name : 'UnknownError' },
    'Worker failed to start',
  );
  Sentry.captureException(error);
  void Sentry.flush(2_000);
  process.exitCode = 1;
});
