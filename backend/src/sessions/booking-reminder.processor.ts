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
import { user } from '../auth/auth.schema';
import {
  practitionerProfile,
  practitionerService,
  service,
} from '../catalog/catalog.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { createServiceLogger } from '../observability/logging';

const POLL_INTERVAL_MS = 60_000; // 1 minute
const REMINDER_WINDOW_HOURS = 24;

const logger = createServiceLogger('wellora-booking-reminder-worker');

@Injectable()
export class BookingReminderProcessor implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;
  private polling = false;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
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
      await this.processReminders();
    } catch (error) {
      logger.error(
        {
          errorType: error instanceof Error ? error.name : 'UnknownError',
        },
        'Booking reminder job failed and will be retried',
      );
      Sentry.captureException(error);
    } finally {
      this.polling = false;
    }
  }

  private async processReminders(): Promise<void> {
    // Find bookings that are confirmed and start within the reminder window
    // A reminder should be sent 24 hours before the session starts
    const now = new Date();
    const reminderWindowStart = new Date(
      now.getTime() + REMINDER_WINDOW_HOURS * 60 * 60 * 1000,
    );
    const reminderWindowEnd = new Date(
      reminderWindowStart.getTime() + 60 * 60 * 1000,
    ); // 1 hour window

    // Query for confirmed bookings that start within the next 24-25 hours
    const upcomingBookings = await this.db
      .select({
        bookingId: booking.id,
        clientId: booking.clientId,
        clientName: user.name,
        practitionerId: booking.practitionerId,
        practitionerUserId: practitionerProfile.userId,
        practitionerName: practitionerProfile.profession,
        serviceName: service.name,
        startsAt: booking.startsAt,
      })
      .from(booking)
      .leftJoin(user, eq(user.id, booking.clientId))
      .leftJoin(
        practitionerProfile,
        eq(practitionerProfile.id, booking.practitionerId),
      )
      .leftJoin(
        practitionerService,
        eq(practitionerService.id, booking.practitionerServiceId),
      )
      .leftJoin(service, eq(service.id, practitionerService.serviceId))
      .where(
        and(
          eq(booking.status, 'confirmed'),
          gt(booking.startsAt, reminderWindowStart),
          lt(booking.startsAt, reminderWindowEnd),
        ),
      );

    for (const b of upcomingBookings) {
      try {
        // Send reminder to client
        if (b.clientId) {
          await this.notificationsService.send({
            userId: b.clientId,
            type: 'booking_reminder',
            resourceType: 'booking',
          });
        }

        // Send reminder to practitioner
        if (b.practitionerUserId) {
          await this.notificationsService.send({
            userId: b.practitionerUserId,
            type: 'booking_reminder',
            resourceType: 'booking',
          });
        }
      } catch (error) {
        logger.error(
          {
            bookingId: b.bookingId,
            errorType: error instanceof Error ? error.name : 'UnknownError',
          },
          'Failed to send booking reminder',
        );
        Sentry.captureException(error);
      }
    }
  }
}
