import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { createServiceLogger } from '../observability/logging';
import { AccountDeletionService } from '../auth/account-deletion.service';

const POLL_INTERVAL_MS = 10_000;
const logger = createServiceLogger('wellora-account-deletion-worker');

@Injectable()
export class AccountDeletionProcessor implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private polling = false;

  constructor(
    private readonly accountDeletionService: AccountDeletionService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.poll(), POLL_INTERVAL_MS);
    this.timer.unref();
    void this.poll();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private async poll(): Promise<void> {
    if (this.polling) {
      return;
    }
    this.polling = true;

    try {
      await this.accountDeletionService.processNext();
    } catch (error) {
      logger.error(
        {
          errorType: error instanceof Error ? error.name : 'UnknownError',
        },
        'Account deletion job failed and will be retried',
      );
      Sentry.captureException(error);
    } finally {
      this.polling = false;
    }
  }
}
