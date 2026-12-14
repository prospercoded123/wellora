import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  date,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import {
  practitionerProfile,
  practitionerService,
} from '../catalog/catalog.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export type RecurringScheduleStatus =
  'active' | 'past_due' | 'paused' | 'frozen' | 'cancelled';

export type BookingStatus =
  | 'held'
  | 'awaiting_payment'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'no_show'
  | 'technical_failure'
  | 'needs_review';

export const paymentMethod = pgTable(
  'payment_method',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull().default('paystack'),
    authorizationCiphertext: text('authorization_ciphertext').notNull(),
    encryptionKeyVersion: text('encryption_key_version').notNull(),
    last4: text('last4'),
    expiryMonth: smallint('expiry_month'),
    expiryYear: smallint('expiry_year'),
    status: text('status')
      .$type<'active' | 'revoked' | 'expired'>()
      .notNull()
      .default('active'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    check('payment_method_provider_check', sql`${table.provider} = 'paystack'`),
    check(
      'payment_method_status_check',
      sql`${table.status} IN ('active', 'revoked', 'expired')`,
    ),
    check(
      'payment_method_last4_check',
      sql`${table.last4} IS NULL OR ${table.last4} ~ '^[0-9]{4}$'`,
    ),
    check(
      'payment_method_expiry_month_check',
      sql`${table.expiryMonth} IS NULL OR ${table.expiryMonth} BETWEEN 1 AND 12`,
    ),
    index('payment_method_user_status_idx').on(table.userId, table.status),
  ],
);

export const recurringSchedule = pgTable(
  'recurring_schedule',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    practitionerServiceId: uuid('practitioner_service_id')
      .notNull()
      .references(() => practitionerService.id, { onDelete: 'restrict' }),
    paymentMethodId: uuid('payment_method_id').references(
      () => paymentMethod.id,
      { onDelete: 'set null' },
    ),
    frequency: text('frequency').$type<'weekly' | 'fortnightly'>().notNull(),
    weekday: smallint('weekday').notNull(),
    localTime: time('local_time').notNull(),
    timezone: text('timezone').notNull(),
    pricePerSessionKobo: bigint('price_per_session_kobo', {
      mode: 'number',
    }).notNull(),
    status: text('status')
      .$type<RecurringScheduleStatus>()
      .notNull()
      .default('active'),
    startsOn: date('starts_on', { mode: 'string' }).notNull(),
    endsOn: date('ends_on', { mode: 'string' }),
    nextChargeAt: timestamp('next_charge_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'recurring_schedule_frequency_check',
      sql`${table.frequency} IN ('weekly', 'fortnightly')`,
    ),
    check(
      'recurring_schedule_weekday_check',
      sql`${table.weekday} BETWEEN 0 AND 6`,
    ),
    check(
      'recurring_schedule_price_check',
      sql`${table.pricePerSessionKobo} > 0`,
    ),
    check(
      'recurring_schedule_status_check',
      sql`${table.status} IN ('active', 'past_due', 'paused', 'frozen', 'cancelled')`,
    ),
    check(
      'recurring_schedule_dates_check',
      sql`${table.endsOn} IS NULL OR ${table.endsOn} >= ${table.startsOn}`,
    ),
    index('recurring_schedule_client_status_idx').on(
      table.clientId,
      table.status,
    ),
  ],
);

export const recurringSchedulePeriod = pgTable(
  'recurring_schedule_period',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    scheduleId: uuid('schedule_id')
      .notNull()
      .references(() => recurringSchedule.id, { onDelete: 'restrict' }),
    periodStart: date('period_start', { mode: 'string' }).notNull(),
    periodEnd: date('period_end', { mode: 'string' }).notNull(),
    chargeAt: timestamp('charge_at', { withTimezone: true }).notNull(),
    sessionCount: smallint('session_count').notNull(),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    status: text('status')
      .$type<
        'scheduled' | 'notified' | 'pending' | 'paid' | 'past_due' | 'cancelled'
      >()
      .notNull()
      .default('scheduled'),
    noticeSentAt: timestamp('notice_sent_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    attemptCount: smallint('attempt_count').notNull().default(0),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('recurring_schedule_period_start_unique').on(
      table.scheduleId,
      table.periodStart,
    ),
    check(
      'recurring_schedule_period_dates_check',
      sql`${table.periodEnd} > ${table.periodStart}`,
    ),
    check(
      'recurring_schedule_period_sessions_check',
      sql`${table.sessionCount} > 0`,
    ),
    check(
      'recurring_schedule_period_amount_check',
      sql`${table.amountKobo} > 0`,
    ),
    check(
      'recurring_schedule_period_status_check',
      sql`${table.status} IN ('scheduled', 'notified', 'pending', 'paid', 'past_due', 'cancelled')`,
    ),
    check(
      'recurring_schedule_period_attempts_check',
      sql`${table.attemptCount} BETWEEN 0 AND 3`,
    ),
    index('recurring_schedule_period_status_charge_idx').on(
      table.status,
      table.chargeAt,
    ),
  ],
);

export const booking = pgTable(
  'booking',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    practitionerServiceId: uuid('practitioner_service_id')
      .notNull()
      .references(() => practitionerService.id, { onDelete: 'restrict' }),
    scheduleId: uuid('schedule_id').references(() => recurringSchedule.id, {
      onDelete: 'set null',
    }),
    schedulePeriodId: uuid('schedule_period_id').references(
      () => recurringSchedulePeriod.id,
      { onDelete: 'set null' },
    ),
    status: text('status').$type<BookingStatus>().notNull().default('held'),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    timezoneSnapshot: text('timezone_snapshot').notNull(),
    priceKobo: bigint('price_kobo', { mode: 'number' }).notNull(),
    currency: text('currency').notNull().default('NGN'),
    holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancelReasonCode: text('cancel_reason_code'),
    cancelReasonText: text('cancel_reason_text'),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'booking_status_check',
      sql`${table.status} IN ('held', 'awaiting_payment', 'confirmed', 'cancelled', 'completed', 'no_show', 'technical_failure', 'needs_review')`,
    ),
    check('booking_time_check', sql`${table.endsAt} > ${table.startsAt}`),
    check('booking_price_check', sql`${table.priceKobo} >= 0`),
    check('booking_currency_check', sql`${table.currency} = 'NGN'`),
    index('booking_client_start_idx').on(table.clientId, table.startsAt),
    index('booking_practitioner_start_idx').on(
      table.practitionerId,
      table.startsAt,
    ),
    index('booking_schedule_period_idx').on(table.schedulePeriodId),
    index('booking_hold_expiry_idx')
      .on(table.holdExpiresAt)
      .where(sql`${table.status} = 'held'`),
  ],
);

export const bookingConsent = pgTable('booking_consent', {
  bookingId: uuid('booking_id')
    .primaryKey()
    .references(() => booking.id, { onDelete: 'cascade' }),
  clientId: uuid('client_id').references(() => user.id, {
    onDelete: 'set null',
  }),
  termsVersion: text('terms_version').notNull(),
  refundPolicyVersion: text('refund_policy_version').notNull(),
  consentedAt: timestamp('consented_at', { withTimezone: true }).notNull(),
  ...withCreatedAt(),
});

export const bookingEvent = pgTable(
  'booking_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'restrict' }),
    actorId: uuid('actor_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    reasonCode: text('reason_code'),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    occurredAt: timestamp('occurred_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...withCreatedAt(),
  },
  (table) => [
    index('booking_event_booking_time_idx').on(
      table.bookingId,
      table.occurredAt.desc(),
    ),
  ],
);

export const recurringScheduleEvent = pgTable(
  'recurring_schedule_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    scheduleId: uuid('schedule_id')
      .notNull()
      .references(() => recurringSchedule.id, { onDelete: 'restrict' }),
    actorId: uuid('actor_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    effectivePeriodStart: date('effective_period_start', { mode: 'string' }),
    reasonCode: text('reason_code'),
    ...withCreatedAt(),
  },
  (table) => [
    index('recurring_schedule_event_schedule_time_idx').on(
      table.scheduleId,
      table.createdAt.desc(),
    ),
  ],
);

export const bookingSchema = {
  paymentMethod,
  recurringSchedule,
  recurringSchedulePeriod,
  booking,
  bookingConsent,
  bookingEvent,
  recurringScheduleEvent,
};
