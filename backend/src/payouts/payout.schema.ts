import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { booking } from '../bookings/booking.schema';
import { practitionerProfile } from '../catalog/catalog.schema';
import { refund } from '../payments/payment.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export type EarningStage =
  | 'upcoming'
  | 'in_refund_window'
  | 'available'
  | 'paid_out'
  | 'reversed'
  | 'owed';

export type PayoutStatus = 'requested' | 'processing' | 'paid' | 'failed';

export const payoutPolicy = pgTable(
  'payout_policy',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    refundWindowDays: smallint('refund_window_days').notNull(),
    minimumPayoutKobo: bigint('minimum_payout_kobo', {
      mode: 'number',
    }).notNull(),
    dailyPayoutCapKobo: bigint('daily_payout_cap_kobo', {
      mode: 'number',
    }).notNull(),
    effectiveFrom: timestamp('effective_from', {
      withTimezone: true,
    }).notNull(),
    effectiveUntil: timestamp('effective_until', { withTimezone: true }),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('payout_policy_effective_from_unique').on(table.effectiveFrom),
    check(
      'payout_policy_refund_window_check',
      sql`${table.refundWindowDays} BETWEEN 1 AND 7`,
    ),
    check('payout_policy_minimum_check', sql`${table.minimumPayoutKobo} > 0`),
    check(
      'payout_policy_daily_cap_check',
      sql`${table.dailyPayoutCapKobo} > 0`,
    ),
    check(
      'payout_policy_effective_range_check',
      sql`${table.effectiveUntil} IS NULL OR ${table.effectiveUntil} > ${table.effectiveFrom}`,
    ),
  ],
);

export const payoutPreference = pgTable(
  'payout_preference',
  {
    practitionerId: uuid('practitioner_id')
      .primaryKey()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    autoPayoutEnabled: boolean('auto_payout_enabled').notNull().default(false),
    weekday: smallint('weekday'),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'payout_preference_weekday_check',
      sql`${table.weekday} IS NULL OR ${table.weekday} BETWEEN 0 AND 6`,
    ),
    check(
      'payout_preference_auto_weekday_check',
      sql`${table.autoPayoutEnabled} = false OR ${table.weekday} IS NOT NULL`,
    ),
  ],
);

export const earningLedgerEntry = pgTable(
  'earning_ledger_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    bookingId: uuid('booking_id').references(() => booking.id, {
      onDelete: 'restrict',
    }),
    refundId: uuid('refund_id').references(() => refund.id, {
      onDelete: 'restrict',
    }),
    entryType: text('entry_type')
      .$type<
        | 'session_share'
        | 'refund_reversal'
        | 'post_payout_debt'
        | 'debt_repayment'
        | 'correction'
      >()
      .notNull(),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    refundWindowDays: smallint('refund_window_days'),
    availableAt: timestamp('available_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'earning_ledger_entry_type_check',
      sql`${table.entryType} IN ('session_share', 'refund_reversal', 'post_payout_debt', 'debt_repayment', 'correction')`,
    ),
    check('earning_ledger_entry_amount_check', sql`${table.amountKobo} <> 0`),
    check(
      'earning_ledger_refund_window_check',
      sql`${table.refundWindowDays} IS NULL OR ${table.refundWindowDays} BETWEEN 1 AND 7`,
    ),
    uniqueIndex('earning_ledger_session_share_booking_unique')
      .on(table.bookingId)
      .where(
        sql`${table.entryType} = 'session_share' AND ${table.bookingId} IS NOT NULL`,
      ),
    index('earning_ledger_practitioner_created_idx').on(
      table.practitionerId,
      table.createdAt.desc(),
    ),
  ],
);

export const earningStage = pgTable(
  'earning_stage',
  {
    earningEntryId: uuid('earning_entry_id')
      .primaryKey()
      .references(() => earningLedgerEntry.id, { onDelete: 'restrict' }),
    stage: text('stage').$type<EarningStage>().notNull(),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'earning_stage_value_check',
      sql`${table.stage} IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed')`,
    ),
    index('earning_stage_value_idx').on(table.stage),
  ],
);

export const earningStageEvent = pgTable(
  'earning_stage_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    earningEntryId: uuid('earning_entry_id')
      .notNull()
      .references(() => earningLedgerEntry.id, { onDelete: 'restrict' }),
    fromStage: text('from_stage').$type<EarningStage>(),
    toStage: text('to_stage').$type<EarningStage>().notNull(),
    reasonCode: text('reason_code').notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'earning_stage_event_to_check',
      sql`${table.toStage} IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed')`,
    ),
    check(
      'earning_stage_event_from_check',
      sql`${table.fromStage} IS NULL OR ${table.fromStage} IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed')`,
    ),
    index('earning_stage_event_entry_time_idx').on(
      table.earningEntryId,
      table.createdAt.desc(),
    ),
  ],
);

export const payout = pgTable(
  'payout',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    currency: text('currency').notNull().default('NGN'),
    status: text('status').$type<PayoutStatus>().notNull().default('requested'),
    trigger: text('trigger').$type<'manual' | 'weekly_auto'>().notNull(),
    providerTransferReference: text('provider_transfer_reference'),
    idempotencyKey: text('idempotency_key').notNull(),
    requestedAt: timestamp('requested_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    failureCode: text('failure_code'),
    ...withTimestamps(),
  },
  (table) => [
    check('payout_amount_check', sql`${table.amountKobo} > 0`),
    check('payout_currency_check', sql`${table.currency} = 'NGN'`),
    check(
      'payout_status_check',
      sql`${table.status} IN ('requested', 'processing', 'paid', 'failed')`,
    ),
    check(
      'payout_trigger_check',
      sql`${table.trigger} IN ('manual', 'weekly_auto')`,
    ),
    uniqueIndex('payout_transfer_reference_unique')
      .on(table.providerTransferReference)
      .where(sql`${table.providerTransferReference} IS NOT NULL`),
    uniqueIndex('payout_idempotency_key_unique').on(table.idempotencyKey),
    uniqueIndex('payout_one_in_progress_per_practitioner_unique')
      .on(table.practitionerId)
      .where(sql`${table.status} IN ('requested', 'processing')`),
    index('payout_practitioner_requested_idx').on(
      table.practitionerId,
      table.requestedAt.desc(),
    ),
  ],
);

export const payoutEvent = pgTable(
  'payout_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    payoutId: uuid('payout_id')
      .notNull()
      .references(() => payout.id, { onDelete: 'restrict' }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    providerReference: text('provider_reference'),
    reasonCode: text('reason_code'),
    ...withCreatedAt(),
  },
  (table) => [
    index('payout_event_payout_time_idx').on(
      table.payoutId,
      table.createdAt.desc(),
    ),
  ],
);

export const payoutAllocation = pgTable(
  'payout_allocation',
  {
    payoutId: uuid('payout_id')
      .notNull()
      .references(() => payout.id, { onDelete: 'restrict' }),
    earningEntryId: uuid('earning_entry_id')
      .notNull()
      .references(() => earningLedgerEntry.id, { onDelete: 'restrict' }),
    amountKobo: bigint('amount_kobo', { mode: 'number' }).notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    primaryKey({
      name: 'payout_allocation_pk',
      columns: [table.payoutId, table.earningEntryId],
    }),
    check('payout_allocation_amount_check', sql`${table.amountKobo} <> 0`),
    index('payout_allocation_earning_entry_idx').on(table.earningEntryId),
  ],
);

export const payoutSchema = {
  payoutPolicy,
  payoutPreference,
  earningLedgerEntry,
  earningStage,
  earningStageEvent,
  payout,
  payoutEvent,
  payoutAllocation,
};
