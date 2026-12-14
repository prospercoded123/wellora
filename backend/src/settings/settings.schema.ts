import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { withTimestamps } from '../database/schema-utils';

export type PlatformFeeStatus = 'active' | 'deprecated';

export const platformFeeSetting = pgTable(
  'platform_fee_setting',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    effectivePercentage: smallint('effective_percentage')
      .notNull(),
    status: text('status')
      .$type<PlatformFeeStatus>()
      .notNull()
      .default('active'),
    effectiveFrom: timestamp('effective_from', { withTimezone: true })
      .notNull()
      .defaultNow(),
    effectiveUntil: timestamp('effective_until', { withTimezone: true }),
    reasonCode: text('reason_code'),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'platform_fee_status_check',
      sql`${table.status} IN ('active', 'deprecated')`,
    ),
    check(
      'platform_fee_percentage_check',
      sql`${table.effectivePercentage} BETWEEN 0 AND 10000`,
    ),
    check(
      'platform_fee_effective_range_check',
      sql`${table.effectiveUntil} IS NULL OR ${table.effectiveUntil} > ${table.effectiveFrom}`,
    ),
    index('platform_fee_setting_status_effective_idx').on(
      table.status,
      table.effectiveFrom,
    ),
  ],
);

// Singleton table to store only the current active platform fee
export const platformFeeConfig = pgTable(
  'platform_fee_config',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    feePercentage: smallint('fee_percentage')
      .notNull(),
    lastUpdatedAt: timestamp('last_updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastUpdatedBy: uuid('last_updated_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
  },
  (table) => [
    check(
      'platform_fee_config_percentage_check',
      sql`${table.feePercentage} BETWEEN 0 AND 10000`,
    ),
  ],
);

export const settingsSchema = {
  platformFeeSetting,
  platformFeeConfig,
};