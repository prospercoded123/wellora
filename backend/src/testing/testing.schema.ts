/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { booking } from '../bookings/booking.schema';
import {
  practitionerProfile,
  testInstrument,
  testInstrumentVersion,
} from '../catalog/catalog.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export type TestAttemptStatus = 'open' | 'submitted' | 'completed' | 'expired';

export const practitionerTestApproval = pgTable(
  'practitioner_test_approval',
  {
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    instrumentId: uuid('instrument_id')
      .notNull()
      .references(() => testInstrument.id, { onDelete: 'restrict' }),
    approvedBy: uuid('approved_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    approvedAt: timestamp('approved_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    primaryKey({
      name: 'practitioner_test_approval_pk',
      columns: [table.practitionerId, table.instrumentId],
    }),
    index('practitioner_test_approval_active_idx').on(
      table.instrumentId,
      table.revokedAt,
    ),
  ],
);

export const testAttempt = pgTable(
  'test_attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'cascade' }),
    instrumentVersionId: uuid('instrument_version_id')
      .notNull()
      .references(() => testInstrumentVersion.id, {
        onDelete: 'restrict',
      }),
    clientId: uuid('client_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    status: text('status').$type<TestAttemptStatus>().notNull().default('open'),
    score: jsonb('score').$type<Record<string, number> | null>(),
    openedAt: timestamp('opened_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    scoredAt: timestamp('scored_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('test_attempt_booking_unique').on(table.bookingId),
    check(
      'test_attempt_status_check',
      sql`${table.status} IN ('open', 'submitted', 'completed', 'expired')`,
    ),
    index('test_attempt_client_created_idx').on(
      table.clientId,
      table.createdAt.desc(),
    ),
  ],
);

export const testConsent = pgTable('test_consent', {
  attemptId: uuid('attempt_id')
    .primaryKey()
    .references(() => testAttempt.id, { onDelete: 'cascade' }),
  clientId: uuid('client_id').references(() => user.id, {
    onDelete: 'set null',
  }),
  consentVersion: text('consent_version').notNull(),
  consentedAt: timestamp('consented_at', { withTimezone: true }).notNull(),
  ...withCreatedAt(),
});

export const testAnswer = pgTable(
  'test_answer',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => testAttempt.id, { onDelete: 'cascade' }),
    questionCode: text('question_code').notNull(),
    answerValue: jsonb('answer_value').notNull(),
    savedAt: timestamp('saved_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('test_answer_attempt_question_unique').on(
      table.attemptId,
      table.questionCode,
    ),
    index('test_answer_attempt_idx').on(table.attemptId),
  ],
);

export const certificate = pgTable(
  'certificate',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => testAttempt.id, { onDelete: 'cascade' }),
    certificateCode: text('certificate_code').notNull(),
    objectKey: text('object_key').notNull(),
    issuedAt: timestamp('issued_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('certificate_attempt_unique').on(table.attemptId),
    uniqueIndex('certificate_code_unique').on(table.certificateCode),
    uniqueIndex('certificate_object_key_unique').on(table.objectKey),
  ],
);

export const testingSchema = {
  practitionerTestApproval,
  testAttempt,
  testConsent,
  testAnswer,
  certificate,
};
