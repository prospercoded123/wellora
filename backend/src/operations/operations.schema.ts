import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { payment } from '../payments/payment.schema';
import { payout } from '../payouts/payout.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export const webhookEvent = pgTable(
  'webhook_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    providerEventId: text('provider_event_id').notNull(),
    eventType: text('event_type').notNull(),
    providerReference: text('provider_reference'),
    payloadSha256: text('payload_sha256').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    status: text('status')
      .$type<'received' | 'processing' | 'processed' | 'failed'>()
      .notNull()
      .default('received'),
    failureCode: text('failure_code'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('webhook_event_provider_event_unique').on(
      table.provider,
      table.providerEventId,
    ),
    check(
      'webhook_event_status_check',
      sql`${table.status} IN ('received', 'processing', 'processed', 'failed')`,
    ),
    index('webhook_event_status_received_idx').on(
      table.status,
      table.receivedAt,
    ),
    index('webhook_event_provider_reference_idx').on(
      table.provider,
      table.providerReference,
    ),
  ],
);

export const idempotencyRecord = pgTable(
  'idempotency_record',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    scope: text('scope').notNull(),
    actorHash: text('actor_hash').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    requestSha256: text('request_sha256').notNull(),
    responseStatus: integer('response_status'),
    responsePayload: jsonb('response_payload').$type<Record<string, unknown>>(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('idempotency_record_scope_actor_key_unique').on(
      table.scope,
      table.actorHash,
      table.idempotencyKey,
    ),
    index('idempotency_record_expires_idx').on(table.expiresAt),
    check(
      'idempotency_record_status_check',
      sql`${table.responseStatus} IS NULL OR ${table.responseStatus} BETWEEN 100 AND 599`,
    ),
  ],
);

export const reconciliationRun = pgTable(
  'reconciliation_run',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    businessDate: date('business_date', { mode: 'string' }).notNull(),
    runNumber: integer('run_number').notNull(),
    status: text('status')
      .$type<'running' | 'completed' | 'mismatch' | 'failed'>()
      .notNull()
      .default('running'),
    startedAt: timestamp('started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('reconciliation_run_provider_date_number_unique').on(
      table.provider,
      table.businessDate,
      table.runNumber,
    ),
    check('reconciliation_run_number_check', sql`${table.runNumber} > 0`),
    check(
      'reconciliation_run_status_check',
      sql`${table.status} IN ('running', 'completed', 'mismatch', 'failed')`,
    ),
  ],
);

export const reconciliationItem = pgTable(
  'reconciliation_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: uuid('run_id')
      .notNull()
      .references(() => reconciliationRun.id, { onDelete: 'cascade' }),
    paymentId: uuid('payment_id').references(() => payment.id, {
      onDelete: 'set null',
    }),
    payoutId: uuid('payout_id').references(() => payout.id, {
      onDelete: 'set null',
    }),
    providerReference: text('provider_reference'),
    internalAmountKobo: bigint('internal_amount_kobo', { mode: 'number' }),
    providerAmountKobo: bigint('provider_amount_kobo', { mode: 'number' }),
    result: text('result')
      .$type<
        | 'matched'
        | 'missing_internal'
        | 'missing_provider'
        | 'amount_mismatch'
        | 'status_mismatch'
      >()
      .notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    resolutionNote: text('resolution_note'),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'reconciliation_item_target_check',
      sql`NOT (${table.paymentId} IS NOT NULL AND ${table.payoutId} IS NOT NULL)`,
    ),
    check(
      'reconciliation_item_result_check',
      sql`${table.result} IN ('matched', 'missing_internal', 'missing_provider', 'amount_mismatch', 'status_mismatch')`,
    ),
    uniqueIndex('reconciliation_item_run_reference_unique')
      .on(table.runId, table.providerReference)
      .where(sql`${table.providerReference} IS NOT NULL`),
    index('reconciliation_item_run_idx').on(table.runId),
  ],
);

export const outboxEvent = pgTable(
  'outbox_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventType: text('event_type').notNull(),
    aggregateType: text('aggregate_type').notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    payload: jsonb('payload')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    status: text('status')
      .$type<'pending' | 'published' | 'failed'>()
      .notNull()
      .default('pending'),
    attemptCount: integer('attempt_count').notNull().default(0),
    availableAt: timestamp('available_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    lastErrorCode: text('last_error_code'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('outbox_event_dedupe_key_unique').on(table.dedupeKey),
    check(
      'outbox_event_status_check',
      sql`${table.status} IN ('pending', 'published', 'failed')`,
    ),
    check('outbox_event_attempt_count_check', sql`${table.attemptCount} >= 0`),
    index('outbox_event_status_available_idx').on(
      table.status,
      table.availableAt,
    ),
  ],
);

export const operationsSchema = {
  webhookEvent,
  idempotencyRecord,
  reconciliationRun,
  reconciliationItem,
  outboxEvent,
};
