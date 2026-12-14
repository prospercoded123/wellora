import {
  Inject,
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { booking } from '../bookings/booking.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { createServiceLogger } from '../observability/logging';
import { DailyService } from './daily.service';
import type { VideoProvider } from './video.provider';

const POLL_INTERVAL_MS = 60_000; // 1 minute
const UPCOMING_WINDOW_HOURS = 48;

const logger = createServiceLogger('wellora-provider-health-monitor');

type ProviderStatus = 'unknown' | 'healthy' | 'down';

@Injectable()
export class ProviderHealthMonitorProcessor
  implements OnModuleInit, OnModuleDestroy
{
  private timer?: NodeJS.Timeout;
  private polling = false;
  private lastStatus: ProviderStatus = 'unknown';

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly videoProvider: DailyService,
    private readonly notificationsService: NotificationsService,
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
      const healthy = await this.videoProvider.healthCheck();
      const status: ProviderStatus = healthy ? 'healthy' : 'down';

      if (!healthy && this.lastStatus !== 'down') {
        // Transition into the down state: notify affected users
        await this.notifyAffectedUsers();
        logger.warn(
          { lastStatus: this.lastStatus },
          'Video provider transitioned to down; users notified',
        );
      } else if (healthy && this.lastStatus === 'down') {
        logger.info('Video provider recovered from down state');
      }

      this.lastStatus = status;
    } catch (error) {
      logger.error(
        {
          errorType: error instanceof Error ? error.name : 'UnknownError',
        },
        'Provider health check poll failed and will be retried',
      );
      Sentry.captureException(error);
    } finally {
      this.polling = false;
    }
  }

  private async notifyAffectedUsers(): Promise<void> {
    const now = new Date();
    const windowEnd = new Date(
      now.getTime() + UPCOMING_WINDOW_HOURS * 60 * 60 * 1000,
    );

    // Confirmed bookings that start within the upcoming window
    const affected = await this.db
      .select({ clientId: booking.clientId })
      .from(booking)
      .where(
        and(
          eq(booking.status, 'confirmed'),
          gt(booking.startsAt, now),
          lt(booking.startsAt, windowEnd),
        ),
      );

    const clientIds = new Set<string>();
    for (const row of affected) {
      if (row.clientId) {
        clientIds.add(row.clientId);
      }
    }

    for (const userId of clientIds) {
      try {
        await this.notificationsService.send({
          userId,
          type: 'video_provider_issue',
          resourceType: 'booking',
        });
      } catch (error) {
        logger.error(
          {
            userId,
            errorType:
              error instanceof Error ? error.name : 'UnknownError',
          },
          'Failed to send video provider issue notification',
        );
        Sentry.captureException(error);
      }
    }
  }
}
