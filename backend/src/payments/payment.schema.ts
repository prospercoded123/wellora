import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { booking, recurringSchedulePeriod } from '../bookings/booking.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export type PaymentStatus =
  'pending' | 'succeeded' | 'failed' | 'partially_refunded' | 'refunded';

export type RefundStatus = 'pending' | 'processed' | 'failed';

export const payment = pgTable(
  'payment',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    schedulePeriodId: uuid('schedule_period_id').references(
      () => recurringSchedulePeriod.id,
      { onDelete: 'restrict' },
    ),
    kind: text('kind')
      .$type<'single_booking' | 'recurring_period' | 'past_due_period'>()
      .notNull(),
    provider: text('provider').notNull().default('paystack'),
    providerReference: text('provider_reference'),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    currency: text('currency').notNull().default('NGN'),
    status: text('status').$type<PaymentStatus>().notNull().default('pending'),
    idempotencyKey: text('idempotency_key').notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    succeededAt: timestamp('succeeded_at', { withTimezone: true }),
    failedAt: timestamp('failed_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'payment_kind_check',
      sql`${table.kind} IN ('single_booking', 'recurring_period', 'past_due_period')`,
    ),
    check('payment_provider_check', sql`${table.provider} = 'paystack'`),
    check(
      'payment_period_kind_check',
      sql`(
        (${table.kind} = 'single_booking' AND ${table.schedulePeriodId} IS NULL)
        OR
        (${table.kind} IN ('recurring_period', 'past_due_period') AND ${table.schedulePeriodId} IS NOT NULL)
      )`,
    ),
    check('payment_amount_check', sql`${table.amountKobo} > 0`),
    check('payment_currency_check', sql`${table.currency} = 'NGN'`),
    check(
      'payment_status_check',
      sql`${table.status} IN ('pending', 'succeeded', 'failed', 'partially_refunded', 'refunded')`,
    ),
    uniqueIndex('payment_provider_reference_unique')
      .on(table.providerReference)
      .where(sql`${table.providerReference} IS NOT NULL`),
    uniqueIndex('payment_idempotency_key_unique').on(table.idempotencyKey),
    uniqueIndex('payment_schedule_period_unique')
      .on(table.schedulePeriodId)
      .where(sql`${table.schedulePeriodId} IS NOT NULL`),
    index('payment_status_created_idx').on(table.status, table.createdAt),
    index('payment_client_created_idx').on(
      table.clientId,
      table.createdAt.desc(),
    ),
  ],
);

export const paymentAllocation = pgTable(
  'payment_allocation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payment.id, { onDelete: 'restrict' }),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => booking.id, { onDelete: 'restrict' }),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    platformFeeKobo: bigint('platform_fee_kobo', { mode: 'number' }).notNull(),
    merchantFeeKobo: bigint('merchant_fee_kobo', { mode: 'number' }).notNull(),
    practitionerShareKobo: bigint('practitioner_share_kobo', {
      mode: 'number',
    }).notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('payment_allocation_booking_unique').on(table.bookingId),
    index('payment_allocation_payment_idx').on(table.paymentId),
    check('payment_allocation_amount_check', sql`${table.amountKobo} > 0`),
    check(
      'payment_allocation_platform_fee_check',
      sql`${table.platformFeeKobo} >= 0`,
    ),
    check(
      'payment_allocation_merchant_fee_check',
      sql`${table.merchantFeeKobo} >= 0`,
    ),
    check(
      'payment_allocation_practitioner_share_check',
      sql`${table.practitionerShareKobo} >= 0`,
    ),
    check(
      'payment_allocation_reconcile_check',
      sql`${table.amountKobo} = ${table.platformFeeKobo} + ${table.merchantFeeKobo} + ${table.practitionerShareKobo}`,
    ),
  ],
);

export const paymentAttempt = pgTable(
  'payment_attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payment.id, { onDelete: 'restrict' }),
    attemptNumber: smallint('attempt_number').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    providerReference: text('provider_reference'),
    status: text('status')
      .$type<'pending' | 'succeeded' | 'failed'>()
      .notNull(),
    declineCode: text('decline_code'),
    retryable: boolean('retryable'),
    attemptedAt: timestamp('attempted_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('payment_attempt_number_unique').on(
      table.paymentId,
      table.attemptNumber,
    ),
    uniqueIndex('payment_attempt_idempotency_unique').on(table.idempotencyKey),
    check('payment_attempt_number_check', sql`${table.attemptNumber} > 0`),
    check(
      'payment_attempt_status_check',
      sql`${table.status} IN ('pending', 'succeeded', 'failed')`,
    ),
    index('payment_attempt_status_time_idx').on(
      table.status,
      table.attemptedAt,
    ),
  ],
);

export const paymentEvent = pgTable(
  'payment_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payment.id, { onDelete: 'restrict' }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    providerReference: text('provider_reference'),
    source: text('source')
      .$type<'api' | 'webhook' | 'reconciliation' | 'admin'>()
      .notNull(),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'payment_event_source_check',
      sql`${table.source} IN ('api', 'webhook', 'reconciliation', 'admin')`,
    ),
    index('payment_event_payment_time_idx').on(
      table.paymentId,
      table.createdAt.desc(),
    ),
  ],
);

export const refundRequest = pgTable(
  'refund_request',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payment.id, { onDelete: 'restrict' }),
    bookingId: uuid('booking_id').references(() => booking.id, {
      onDelete: 'set null',
    }),
    requestedBy: uuid('requested_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    reasonCode: text('reason_code').notNull(),
    reasonText: text('reason_text'),
    status: text('status')
      .$type<'requested' | 'approved' | 'declined' | 'processed' | 'failed'>()
      .notNull()
      .default('requested'),
    decidedBy: uuid('decided_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    decisionReason: text('decision_reason'),
    requestedAt: timestamp('requested_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'refund_request_status_check',
      sql`${table.status} IN ('requested', 'approved', 'declined', 'processed', 'failed')`,
    ),
    index('refund_request_status_requested_idx').on(
      table.status,
      table.requestedAt,
    ),
    index('refund_request_payment_idx').on(table.paymentId),
  ],
);

export const refund = pgTable(
  'refund',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    refundRequestId: uuid('refund_request_id')
      .notNull()
      .references(() => refundRequest.id, { onDelete: 'restrict' }),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payment.id, { onDelete: 'restrict' }),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    providerReference: text('provider_reference'),
    idempotencyKey: text('idempotency_key').notNull(),
    status: text('status').$type<RefundStatus>().notNull().default('pending'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    failureCode: text('failure_code'),
    ...withTimestamps(),
  },
  (table) => [
    check('refund_amount_check', sql`${table.amountKobo} > 0`),
    check(
      'refund_status_check',
      sql`${table.status} IN ('pending', 'processed', 'failed')`,
    ),
    uniqueIndex('refund_provider_reference_unique')
      .on(table.providerReference)
      .where(sql`${table.providerReference} IS NOT NULL`),
    uniqueIndex('refund_idempotency_key_unique').on(table.idempotencyKey),
    index('refund_payment_idx').on(table.paymentId),
  ],
);

export const refundEvent = pgTable(
  'refund_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    refundId: uuid('refund_id')
      .notNull()
      .references(() => refund.id, { onDelete: 'restrict' }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    providerReference: text('provider_reference'),
    source: text('source')
      .$type<'api' | 'webhook' | 'reconciliation' | 'admin'>()
      .notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'refund_event_source_check',
      sql`${table.source} IN ('api', 'webhook', 'reconciliation', 'admin')`,
    ),
    index('refund_event_refund_time_idx').on(
      table.refundId,
      table.createdAt.desc(),
    ),
  ],
);

export const paymentSchema = {
  payment,
  paymentAllocation,
  paymentAttempt,
  paymentEvent,
  refundRequest,
  refund,
  refundEvent,
};
