import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { booking } from '../bookings/booking.schema';
import { practitionerProfile } from '../catalog/catalog.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export const videoRoom = pgTable(
  'video_room',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'restrict' }),
    provider: text('provider').notNull().default('daily'),
    providerRoomName: text('provider_room_name').notNull(),
    status: text('status')
      .$type<'pending' | 'ready' | 'failed' | 'expired'>()
      .notNull()
      .default('pending'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    failureCode: text('failure_code'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('video_room_booking_unique').on(table.bookingId),
    uniqueIndex('video_room_provider_room_name_unique').on(
      table.providerRoomName,
    ),
    check('video_room_provider_check', sql`${table.provider} = 'daily'`),
    check(
      'video_room_status_check',
      sql`${table.status} IN ('pending', 'ready', 'failed', 'expired')`,
    ),
    index('video_room_status_created_idx').on(table.status, table.createdAt),
  ],
);

export const attendanceEvent = pgTable(
  'attendance_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => videoRoom.id, { onDelete: 'restrict' }),
    providerEventId: text('provider_event_id').notNull(),
    participantRole: text('participant_role')
      .$type<'client' | 'practitioner'>()
      .notNull(),
    eventType: text('event_type').$type<'joined' | 'left'>().notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('attendance_event_provider_event_id_unique').on(
      table.providerEventId,
    ),
    check(
      'attendance_event_role_check',
      sql`${table.participantRole} IN ('client', 'practitioner')`,
    ),
    check(
      'attendance_event_type_check',
      sql`${table.eventType} IN ('joined', 'left')`,
    ),
    index('attendance_event_room_occurred_idx').on(
      table.roomId,
      table.occurredAt,
    ),
  ],
);

export const sessionOutcome = pgTable(
  'session_outcome',
  {
    bookingId: uuid('booking_id')
      .primaryKey()
      .references(() => booking.id, { onDelete: 'restrict' }),
    outcome: text('outcome')
      .$type<
        | 'completed'
        | 'client_no_show'
        | 'practitioner_no_show'
        | 'technical_failure'
        | 'needs_review'
      >()
      .notNull(),
    decidedBy: text('decided_by').$type<'system' | 'admin'>().notNull(),
    reviewedBy: uuid('reviewed_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    reasonCode: text('reason_code'),
    practitionerNotes: text('practitioner_notes'),
    decidedAt: timestamp('decided_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'session_outcome_value_check',
      sql`${table.outcome} IN ('completed', 'client_no_show', 'practitioner_no_show', 'technical_failure', 'needs_review')`,
    ),
    check(
      'session_outcome_decider_check',
      sql`${table.decidedBy} IN ('system', 'admin')`,
    ),
  ],
);

export const conversation = pgTable(
  'conversation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('conversation_participants_unique').on(
      table.clientId,
      table.practitionerId,
    ),
  ],
);

export const message = pgTable(
  'message',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversation.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    clientMessageId: text('client_message_id').notNull(),
    body: text('body'),
    readAt: timestamp('read_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('message_sender_client_message_unique')
      .on(table.senderId, table.clientMessageId)
      .where(sql`${table.senderId} IS NOT NULL`),
    index('message_conversation_created_idx').on(
      table.conversationId,
      table.createdAt.desc(),
    ),
    check(
      'message_body_or_attachment_check',
      sql`${table.body} IS NOT NULL OR EXISTS (
        SELECT 1 FROM message_attachment WHERE message_id = ${table.id}
      )`,
    ),
  ],
);

export const messageAttachment = pgTable(
  'message_attachment',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => message.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull(),
    contentType: text('content_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    durationMs: integer('duration_ms'),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('message_attachment_message_unique').on(table.messageId),
    check(
      'message_attachment_content_type_check',
      sql`${table.contentType} IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'audio/ogg', 'audio/opus')`,
    ),
    check(
      'message_attachment_size_check',
      sql`${table.sizeBytes} BETWEEN 1 AND 10485760`, // 10 MB max
    ),
  ],
);

export const conversationBooking = pgTable(
  'conversation_booking',
  {
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversation.id, { onDelete: 'cascade' }),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({
      name: 'conversation_booking_pk',
      columns: [table.conversationId, table.bookingId],
    }),
    index('conversation_booking_booking_idx').on(table.bookingId),
  ],
);

export const messageReport = pgTable(
  'message_report',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => message.id, { onDelete: 'cascade' }),
    reportedBy: uuid('reported_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    reasonCode: text('reason_code').notNull(),
    status: text('status')
      .$type<'open' | 'reviewed' | 'actioned' | 'dismissed'>()
      .notNull()
      .default('open'),
    reviewedBy: uuid('reviewed_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    resolutionNote: text('resolution_note'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'message_report_status_check',
      sql`${table.status} IN ('open', 'reviewed', 'actioned', 'dismissed')`,
    ),
    index('message_report_status_created_idx').on(
      table.status,
      table.createdAt,
    ),
    index('message_report_message_idx').on(table.messageId),
  ],
);

export const sessionSchema = {
  videoRoom,
  attendanceEvent,
  sessionOutcome,
  conversation,
  conversationBooking,
  message,
  messageAttachment,
  messageReport,
};