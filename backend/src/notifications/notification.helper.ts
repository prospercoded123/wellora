import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  notification,
  notificationPreference,
  type NotificationType,
} from './notification.schema';
import { randomUUID } from 'node:crypto';

export interface SendNotificationOptions {
  userId: string;
  type: NotificationType;
  inAppOnly?: boolean;
  emailOnly?: boolean;
  subject?: string;
  resourceType?: string;
  resourceId?: string;
  // Template-specific variables can be added here
}

export class NotificationHelper {
  constructor(private readonly db: NodePgDatabase<any>) {}

  async send(options: SendNotificationOptions): Promise<void> {
    const { userId, type, resourceType, resourceId } = options;

    // Check if in-app notification is enabled for this type
    const [inAppPref] = await this.db
      .select()
      .from(notificationPreference)
      .where(
        and(
          eq(notificationPreference.userId, userId),
          eq(notificationPreference.type, type),
          eq(notificationPreference.channel, 'in_app'),
        ),
      )
      .limit(1);

    const inAppEnabled = inAppPref?.enabled !== false; // Default to true if no preference

    // Send in-app notification
    if (inAppEnabled) {
      await this.createInAppNotification(
        userId,
        type,
        resourceType,
        resourceId,
      );
    }

    // Email queueing will be handled by NotificationsService when booking/payment workflows are ready
  }

  async createInAppNotification(
    userId: string,
    type: NotificationType,
    resourceType?: string,
    resourceId?: string,
  ): Promise<void> {
    await this.db.insert(notification).values({
      id: randomUUID(),
      userId,
      type,
      resourceType: resourceType ?? null,
      resourceId: resourceId ?? null,
      templateKey: type,
    });
  }

  async getUserPreferences(userId: string): Promise<
    Array<{
      type: NotificationType;
      channel: 'email' | 'in_app';
      enabled: boolean;
    }>
  > {
    const prefs = await this.db
      .select()
      .from(notificationPreference)
      .where(eq(notificationPreference.userId, userId));

    return prefs.map((p) => ({
      type: p.type,
      channel: p.channel,
      enabled: p.enabled,
    }));
  }
}
