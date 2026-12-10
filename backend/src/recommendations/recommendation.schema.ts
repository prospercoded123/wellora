import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { practitionerProfile } from '../catalog/catalog.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export interface RecommendationNeeds {
  concernCodes: string[];
  serviceCode?: string;
  languageCodes: string[];
  sessionFormat?: string;
}

export interface RecommendationScoreComponents {
  languageMatch: number;
  preferenceMatch: number;
  rating: number;
  availability: number;
  semanticSimilarity: number;
}

export const aiConsent = pgTable(
  'ai_consent',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    consentVersion: text('consent_version').notNull(),
    status: text('status').$type<'granted' | 'withdrawn'>().notNull(),
    changedAt: timestamp('changed_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'ai_consent_status_check',
      sql`${table.status} IN ('granted', 'withdrawn')`,
    ),
    index('ai_consent_client_changed_idx').on(
      table.clientId,
      table.changedAt.desc(),
    ),
  ],
);

export const practitionerEmbedding = pgTable(
  'practitioner_embedding',
  {
    practitionerId: uuid('practitioner_id')
      .primaryKey()
      .references(() => practitionerProfile.id, { onDelete: 'cascade' }),
    embedding: vector('embedding', { dimensions: 768 }).notNull(),
    modelVersion: text('model_version').notNull(),
    sourceProfileUpdatedAt: timestamp('source_profile_updated_at', {
      withTimezone: true,
    }).notNull(),
    embeddedAt: timestamp('embedded_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    ...withTimestamps(),
  },
  (table) => [
    index('practitioner_embedding_hnsw_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops'),
    ),
  ],
);

export const recommendationRun = pgTable(
  'recommendation_run',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    needs: jsonb('needs').$type<RecommendationNeeds>().notNull(),
    modelVersion: text('model_version').notNull(),
    promptVersion: text('prompt_version').notNull(),
    rankingVersion: text('ranking_version').notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    index('recommendation_run_client_created_idx').on(
      table.clientId,
      table.createdAt.desc(),
    ),
  ],
);

export const recommendationCandidate = pgTable(
  'recommendation_candidate',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => recommendationRun.id, { onDelete: 'cascade' }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    rank: smallint('rank').notNull(),
    scoreComponents: jsonb('score_components')
      .$type<RecommendationScoreComponents>()
      .notNull(),
    reasonCodes: text('reason_codes').array().notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    primaryKey({
      name: 'recommendation_candidate_pk',
      columns: [table.runId, table.practitionerId],
    }),
    uniqueIndex('recommendation_candidate_rank_unique').on(
      table.runId,
      table.rank,
    ),
    check(
      'recommendation_candidate_rank_check',
      sql`${table.rank} BETWEEN 1 AND 5`,
    ),
  ],
);

export const recommendationReport = pgTable(
  'recommendation_report',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: uuid('run_id')
      .notNull()
      .references(() => recommendationRun.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    reasonCode: text('reason_code').notNull(),
    status: text('status')
      .$type<'open' | 'reviewed' | 'resolved'>()
      .notNull()
      .default('open'),
    reviewedBy: uuid('reviewed_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'recommendation_report_status_check',
      sql`${table.status} IN ('open', 'reviewed', 'resolved')`,
    ),
    index('recommendation_report_status_created_idx').on(
      table.status,
      table.createdAt,
    ),
  ],
);

export const aiRuntimeSetting = pgTable(
  'ai_runtime_setting',
  {
    id: smallint('id').primaryKey().default(1),
    recommendationsEnabled: boolean('recommendations_enabled')
      .notNull()
      .default(false),
    dailyUserLimit: smallint('daily_user_limit').notNull().default(5),
    monthlyBudgetKobo: bigint('monthly_budget_kobo', {
      mode: 'number',
    }).notNull(),
    updatedBy: uuid('updated_by').references(() => user.id, {
      onDelete: 'set null',
    }),
    ...withTimestamps(),
  },
  (table) => [
    check('ai_runtime_setting_singleton_check', sql`${table.id} = 1`),
    check(
      'ai_runtime_setting_daily_limit_check',
      sql`${table.dailyUserLimit} > 0`,
    ),
  ],
);

export const aiUsageDaily = pgTable(
  'ai_usage_daily',
  {
    clientId: uuid('client_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    usageDate: date('usage_date', { mode: 'string' }).notNull(),
    requestCount: smallint('request_count').notNull().default(0),
    estimatedCostKobo: bigint('estimated_cost_kobo', {
      mode: 'number',
    })
      .notNull()
      .default(0),
    ...withTimestamps(),
  },
  (table) => [
    primaryKey({
      name: 'ai_usage_daily_pk',
      columns: [table.clientId, table.usageDate],
    }),
    check('ai_usage_daily_count_check', sql`${table.requestCount} >= 0`),
  ],
);

export const recommendationSchema = {
  aiConsent,
  practitionerEmbedding,
  recommendationRun,
  recommendationCandidate,
  recommendationReport,
  aiRuntimeSetting,
  aiUsageDaily,
};
