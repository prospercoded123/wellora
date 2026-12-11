import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { EmailQueueService } from '../jobs/queue/email-queue.service';
import type { EmailMessage } from './email/email-provider.interface';
import {
  notification,
  notificationPreference,
  type NotificationType,
} from './notification.schema';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  resourceType?: string;
  resourceId?: string;
}

export interface SendNotificationOptions {
  userId: string;
  type: NotificationType;
  subject?: string;
  resourceType?: string;
  resourceId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async createInApp(input: CreateNotificationInput) {
    const [created] = await this.db
      .insert(notification)
      .values({
        id: randomUUID(),
        userId: input.userId,
        type: input.type,
        resourceType: input.resourceType ?? null,
        resourceId: input.resourceId ?? null,
        templateKey: input.type,
      })
      .returning();

    if (!created) {
      throw new Error('Notification insert returned no row');
    }
    return created;
  }

  async listForUser(userId: string, limit = 50, offset = 0) {
    return this.db
      .select()
      .from(notification)
      .where(eq(notification.userId, userId))
      .orderBy(desc(notification.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async markRead(userId: string, notificationId: string) {
    const [updated] = await this.db
      .update(notification)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notification.id, notificationId),
          eq(notification.userId, userId),
        ),
      )
      .returning();

    if (!updated) {
      throw new NotFoundException();
    }
    return updated;
  }

  async queueEmail(message: EmailMessage): Promise<string> {
    return this.emailQueue.enqueue(message);
  }

  /**
   * Check if a notification type/channel is enabled for a user.
   * Returns true by default if no preference exists.
   */
  async isNotificationEnabled(
    userId: string,
    type: NotificationType,
    channel: 'email' | 'in_app',
  ): Promise<boolean> {
    const [pref] = await this.db
      .select()
      .from(notificationPreference)
      .where(
        and(
          eq(notificationPreference.userId, userId),
          eq(notificationPreference.type, type),
          eq(notificationPreference.channel, channel),
        ),
      )
      .limit(1);

    // Default to true if no preference exists
    return pref?.enabled !== false;
  }

  /**
   * Send both in-app and email notifications respecting user preferences.
   * Only creates in-app notification; email queueing is ready for integration
   * when booking/payment workflows are implemented.
   */
  async send(options: SendNotificationOptions): Promise<void> {
    const { userId, type, resourceType, resourceId } = options;

    // Check if in-app notification is enabled
    const inAppEnabled = await this.isNotificationEnabled(
      userId,
      type,
      'in_app',
    );

    if (inAppEnabled) {
      await this.createInApp({
        userId,
        type,
        resourceType,
        resourceId,
      });
    }

    // Email queueing will be activated when booking/payment features are ready
    // The notificationDelivery table tracks email send status
  }

  /**
   * Get all notification preferences for a user.
   */
  async getUserPreferences(userId: string) {
    return await this.db.query.notificationPreference.findMany({
      where: eq(notificationPreference.userId, userId),
    });
  }
}
