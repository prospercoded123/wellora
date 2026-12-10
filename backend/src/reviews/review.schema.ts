import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { booking } from '../bookings/booking.schema';
import { practitionerProfile } from '../catalog/catalog.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export type ReviewStatus = 'published' | 'text_hidden' | 'removed_fraud';

export const review = pgTable(
  'review',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'restrict' }),
    clientId: uuid('client_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    rating: smallint('rating').notNull(),
    body: text('body'),
    status: text('status').$type<ReviewStatus>().notNull().default('published'),
    submittedAt: timestamp('submitted_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    editedUntil: timestamp('edited_until', { withTimezone: true }).notNull(),
    textDeletedAt: timestamp('text_deleted_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('review_booking_unique').on(table.bookingId),
    check('review_rating_check', sql`${table.rating} BETWEEN 1 AND 10`),
    check(
      'review_body_length_check',
      sql`${table.body} IS NULL OR char_length(${table.body}) <= 1000`,
    ),
    check(
      'review_status_check',
      sql`${table.status} IN ('published', 'text_hidden', 'removed_fraud')`,
    ),
    index('review_practitioner_submitted_idx').on(
      table.practitionerId,
      table.submittedAt.desc(),
    ),
  ],
);

export const reviewReport = pgTable(
  'review_report',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => review.id, { onDelete: 'cascade' }),
    reportedBy: uuid('reported_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    reasonCode: text('reason_code').notNull(),
    status: text('status')
      .$type<'open' | 'reviewed' | 'actioned' | 'dismissed'>()
      .notNull()
      .default('open'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('review_report_review_reporter_unique').on(
      table.reviewId,
      table.reportedBy,
    ),
    check(
      'review_report_status_check',
      sql`${table.status} IN ('open', 'reviewed', 'actioned', 'dismissed')`,
    ),
    index('review_report_status_created_idx').on(table.status, table.createdAt),
  ],
);

export const reviewModerationEvent = pgTable(
  'review_moderation_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => review.id, { onDelete: 'restrict' }),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    action: text('action')
      .$type<'hide_text' | 'restore_text' | 'confirm_fraud'>()
      .notNull(),
    reason: text('reason').notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'review_moderation_action_check',
      sql`${table.action} IN ('hide_text', 'restore_text', 'confirm_fraud')`,
    ),
    index('review_moderation_event_review_time_idx').on(
      table.reviewId,
      table.createdAt.desc(),
    ),
  ],
);

export const reviewSchema = {
  review,
  reviewReport,
  reviewModerationEvent,
};
