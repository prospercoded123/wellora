import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { practitionerInvitation } from '../catalog/catalog.schema';

export type NotificationType =
  | 'account_update'
  | 'verification_update'
  | 'invitation_sent'
  | 'booking_update'
  | 'booking_reminder'
  | 'payment_update'
  | 'refund_update'
  | 'recurring_payment_failed'
  | 'new_message'
  | 'licence_expiry'
  | 'test_completion'
  | 'review_prompt'
  | 'video_provider_issue';

export type NotificationChannel = 'email' | 'in_app';
export type NotificationDeliveryStatus =
  'queued' | 'sent' | 'failed' | 'suppressed';

export const notificationPreference = pgTable(
  'notification_preference',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('notification_type').$type<NotificationType>().notNull(),
    channel: text('channel').$type<NotificationChannel>().notNull(),
    enabled: boolean('enabled').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'notification_preference_type_check',
      sql`${table.type} IN ('account_update', 'verification_update', 'invitation_sent', 'booking_update', 'booking_reminder', 'payment_update', 'refund_update', 'recurring_payment_failed', 'new_message', 'licence_expiry', 'test_completion', 'review_prompt', 'video_provider_issue')`,
    ),
    check(
      'notification_preference_channel_check',
      sql`${table.channel} IN ('email', 'in_app')`,
    ),
    uniqueIndex('notification_preference_user_type_channel_unique').on(
      table.userId,
      table.type,
      table.channel,
    ),
  ],
);

export const notification = pgTable(
  'notification',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').$type<NotificationType>().notNull(),
    resourceType: text('resource_type'),
    resourceId: text('resource_id'),
    templateKey: text('template_key').notNull().default('account_update'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    readAt: timestamp('read_at', { withTimezone: true }),
  },
  (table) => [
    check(
      'notification_type_check',
      sql`${table.type} IN ('account_update', 'verification_update', 'invitation_sent', 'booking_update', 'booking_reminder', 'payment_update', 'refund_update', 'recurring_payment_failed', 'new_message', 'licence_expiry', 'test_completion', 'review_prompt', 'video_provider_issue')`,
    ),
    uniqueIndex('notification_id_user_id_unique').on(table.id, table.userId),
    index('notification_user_created_at_idx').on(
      table.userId,
      table.createdAt.desc(),
    ),
    index('notification_user_read_at_idx').on(table.userId, table.readAt),
  ],
);

export const notificationDelivery = pgTable(
  'notification_delivery',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    notificationId: uuid('notification_id'),
    invitationId: uuid('invitation_id').references(
      () => practitionerInvitation.id,
      { onDelete: 'cascade' },
    ),
    userId: uuid('user_id').references(() => user.id, {
      onDelete: 'cascade',
    }),
    channel: text('channel').$type<NotificationChannel>().notNull(),
    templateKey: text('template_key').notNull(),
    provider: text('provider').notNull(),
    providerMessageId: text('provider_message_id'),
    status: text('status')
      .$type<NotificationDeliveryStatus>()
      .notNull()
      .default('queued'),
    attemptCount: integer('attempt_count').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    failureCode: text('failure_code'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'notification_delivery_target_check',
      sql`(
        (${table.notificationId} IS NOT NULL AND ${table.invitationId} IS NULL AND ${table.userId} IS NOT NULL)
        OR
        (${table.notificationId} IS NULL AND ${table.invitationId} IS NOT NULL AND ${table.channel} = 'email' AND ${table.userId} IS NULL)
      )`,
    ),
    check(
      'notification_delivery_channel_check',
      sql`${table.channel} IN ('email', 'in_app')`,
    ),
    check(
      'notification_delivery_status_check',
      sql`${table.status} IN ('queued', 'sent', 'failed', 'suppressed')`,
    ),
    foreignKey({
      name: 'notification_delivery_notification_user_fk',
      columns: [table.notificationId, table.userId],
      foreignColumns: [notification.id, notification.userId],
    }).onDelete('cascade'),
    uniqueIndex('notification_delivery_notification_channel_unique')
      .on(table.notificationId, table.channel)
      .where(sql`${table.notificationId} IS NOT NULL`),
    uniqueIndex('notification_delivery_invitation_channel_unique')
      .on(table.invitationId, table.channel)
      .where(sql`${table.invitationId} IS NOT NULL`),
    index('notification_delivery_status_due_idx').on(
      table.status,
      table.nextAttemptAt,
    ),
  ],
);

export const notificationSchema = {
  notificationPreference,
  notification,
  notificationDelivery,
};
