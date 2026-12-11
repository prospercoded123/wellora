import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Logger as PinoLogger } from 'nestjs-pino';
import * as Sentry from '@sentry/node';
import { AppModule } from './app.module';
import { DatabaseService } from './database/database.service';
import { createServiceLogger } from './observability/logging';
import { initializeSentry } from './observability/sentry';

async function bootstrap() {
  const logger = createServiceLogger('wellora-api');
  if (!initializeSentry('api')) {
    logger.warn(
      { configuration: 'SENTRY_DSN' },
      'Sentry reporting is disabled',
    );
  }

  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));

  // Set trust proxy for the HTTP adapter

  const httpAdapter = app.getHttpAdapter();
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
  httpAdapter.getInstance().set('trust proxy', getTrustedProxyHops());
  app.flushLogs();
  await app.get(DatabaseService).checkConnection();
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap().catch(async (error: unknown) => {
  const logger = createServiceLogger('wellora-api');
  logger.error(
    { errorType: error instanceof Error ? error.name : 'UnknownError' },
    'Application failed to start',
  );
  Sentry.captureException(error);
  await Sentry.flush(2_000);
  process.exitCode = 1;
});

function getTrustedProxyHops(): number {
  const rawHops = process.env.TRUST_PROXY_HOPS?.trim() || '1';
  const hops = Number(rawHops);
  if (!Number.isSafeInteger(hops) || hops < 0) {
    throw new Error('TRUST_PROXY_HOPS must be a non-negative integer');
  }
  return hops;
}
